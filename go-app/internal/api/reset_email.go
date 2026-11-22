package api

import (
	"context"
	"crypto/sha256"
	"crypto/tls"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/smtp"
	"net/url"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
)

type Options struct {
	AvatarDir                                      string
	LegacyAvatarDir                                string
	Redis                                          *redis.Client
	SMTPAddr, SMTPUsername, SMTPPassword, SMTPFrom string
	FrontendURL                                    string
}

var reserveReset = redis.NewScript(`
if redis.call('EXISTS', KEYS[2]) == 1 then return 1 end
local count = redis.call('INCR', KEYS[1])
redis.call('EXPIRE', KEYS[1], 86400)
if count < 5 then return 0 end
redis.call('DEL', KEYS[1])
if redis.call('EXISTS', KEYS[3]) == 1 then
  redis.call('SET', KEYS[2], 1, 'EX', 86400)
  redis.call('DEL', KEYS[3])
  return 24
end
redis.call('SET', KEYS[2], 1, 'EX', 7200)
redis.call('SET', KEYS[3], 1, 'EX', 86400)
return 2
`)

func (a *API) forgotPassword(w http.ResponseWriter, r *http.Request) {
	var input struct{ Email string }
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&input); err != nil || !validEmail(strings.TrimSpace(input.Email)) {
		send(w, 200, map[string]any{"success": false, "errors": map[string][]string{"email": {"Enter a valid email address."}}})
		return
	}
	opts := a.options
	host, _, err := net.SplitHostPort(opts.SMTPAddr)
	front, frontErr := url.Parse(opts.FrontendURL)
	if err != nil || host == "" || !validEmail(opts.SMTPFrom) || opts.Redis == nil || frontErr != nil || front.Host == "" ||
		(front.Scheme != "http" && front.Scheme != "https") || front.User != nil {
		send(w, 503, map[string]any{"success": false, "message": "Password reset email is unavailable."})
		return
	}
	ctx := r.Context()
	var id int64
	var recipient string
	err = a.db.QueryRowContext(ctx, "SELECT id,email FROM users WHERE email=$1 AND is_active", strings.TrimSpace(input.Email)).Scan(&id, &recipient)
	response := func() {
		send(w, 200, map[string]any{"success": true, "message": "If this account exists, a password reset link has been sent."})
	}
	if errors.Is(err, sql.ErrNoRows) {
		response()
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	if !validEmail(recipient) {
		internalError(w, errors.New("invalid reset recipient"))
		return
	}
	key := fmt.Sprintf("spiderwall:password-reset:%d", id)
	block, err := reserveReset.Run(ctx, opts.Redis, []string{key + ":attempts", key + ":block", key + ":previous"}).Int()
	if err != nil {
		internalError(w, err)
		return
	}
	if block != 0 {
		message := "Too many reset attempts. Try again later."
		if block > 1 {
			message = fmt.Sprintf("Too many reset attempts. You are blocked for %d hours.", block)
		}
		send(w, 429, map[string]any{"success": false, "message": message})
		return
	}
	token, err := randomHex(32)
	if err != nil {
		internalError(w, err)
		return
	}
	sum := sha256.Sum256([]byte(token))
	digest := hex.EncodeToString(sum[:])
	var resetID int64
	err = a.db.QueryRowContext(ctx, `INSERT INTO users_resetpassword (user_id_id,token,issue_date,expire_date)
	VALUES ($1,$2,now(),now()+interval '15 minutes') RETURNING id`, id, digest).Scan(&resetID)
	if err != nil {
		internalError(w, err)
		return
	}
	front.Path = strings.TrimRight(front.Path, "/") + "/reset-password"
	front.RawPath = ""
	front.Fragment = ""
	front.RawQuery = url.Values{"token": {token}}.Encode()
	if err := sendResetEmail(ctx, opts, host, recipient, front.String()); err != nil {
		cleanup, cancel := context.WithTimeout(context.WithoutCancel(ctx), 2*time.Second)
		defer cancel()
		if _, cleanupErr := a.db.ExecContext(cleanup, "DELETE FROM users_resetpassword WHERE id=$1", resetID); cleanupErr != nil {
			internalError(w, errors.Join(err, cleanupErr))
			return
		}
		internalError(w, err)
		return
	}
	response()
}

func sendResetEmail(ctx context.Context, opts Options, host, to, link string) error {
	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	conn, err := (&net.Dialer{}).DialContext(ctx, "tcp", opts.SMTPAddr)
	if err != nil {
		return err
	}
	defer conn.Close()
	deadline, _ := ctx.Deadline()
	if err := conn.SetDeadline(deadline); err != nil {
		return err
	}
	client, err := smtp.NewClient(conn, host)
	if err != nil {
		return err
	}
	defer client.Close()
	if err := client.StartTLS(&tls.Config{ServerName: host, MinVersion: tls.VersionTLS12}); err != nil {
		return err
	}
	if opts.SMTPUsername != "" {
		if err := client.Auth(smtp.PlainAuth("", opts.SMTPUsername, opts.SMTPPassword, host)); err != nil {
			return err
		}
	}
	if err := client.Mail(opts.SMTPFrom); err != nil {
		return err
	}
	if err := client.Rcpt(to); err != nil {
		return err
	}
	body, err := client.Data()
	if err != nil {
		return err
	}
	_, err = fmt.Fprintf(body, "From: %s\r\nTo: %s\r\nSubject: Reset Password Link\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nReset your Spiderwall password within 15 minutes:\r\n%s\r\n", opts.SMTPFrom, to, link)
	if err != nil {
		return err
	}
	return body.Close()
}
