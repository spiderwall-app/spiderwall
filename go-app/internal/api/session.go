package api

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha1"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"
	"encoding/base32"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"hash"
	"net/http"
	"net/mail"
	"strconv"
	"strings"
	"time"

	"golang.org/x/crypto/pbkdf2"
)

const (
	accessLifetime  = 30 * time.Minute
	refreshLifetime = 7 * 24 * time.Hour
	pendingLifetime = 5 * time.Minute
	pendingCookie   = "spiderwall_mfa"
)

type loginUser struct {
	user
	Jobs         *string `json:"jobs"`
	Organization *string `json:"org_name"`
	password     string
	mfa          bool
	otp          *string
	recovery     *string
}

const loginColumns = "id,name,last_name,email,role,profile_image,jobs,org_name,password,two_factor_enabled,two_factor_secret,two_factor_recovery_codes"

func readLoginUser(row interface{ Scan(...any) error }) (loginUser, error) {
	var u loginUser
	err := row.Scan(&u.ID, &u.Name, &u.LastName, &u.Email, &u.Role, &u.Image, &u.Jobs, &u.Organization, &u.password, &u.mfa, &u.otp, &u.recovery)
	u.formatImage()
	return u, err
}

func (u *user) formatImage() {
	if u.Image != nil && *u.Image != "" {
		image := "/uploads/" + strings.TrimLeft(*u.Image, "/")
		u.Image = &image
	} else {
		u.Image = nil
	}
}

func djangoPassword(password, stored string) (matches, supported bool) {
	parts := strings.Split(stored, "$")
	if len(parts) != 4 {
		return false, false
	}
	var digest func() hash.Hash
	switch parts[0] {
	case "pbkdf2_sha256":
		digest = sha256.New
	case "pbkdf2_sha1":
		digest = sha1.New
	default:
		return false, false
	}
	iterations, err := strconv.Atoi(parts[1])
	if err != nil || iterations < 1 || iterations > 5000000 {
		return false, false
	}
	expected, err := base64.StdEncoding.DecodeString(parts[3])
	if err != nil || len(expected) != digest().Size() {
		return false, false
	}
	actual := pbkdf2.Key([]byte(password), []byte(parts[2]), iterations, len(expected), digest)
	return subtle.ConstantTimeCompare(actual, expected) == 1, true
}

func (a *API) issueToken(id int64, kind string, lifetime time.Duration) (string, error) {
	var jti [16]byte
	if _, err := rand.Read(jti[:]); err != nil {
		return "", err
	}
	now := time.Now()
	jsonBody, err := json.Marshal(map[string]any{
		"user_id": strconv.FormatInt(id, 10), "token_type": kind,
		"iat": now.Unix(), "exp": now.Add(lifetime).Unix(), "jti": hex.EncodeToString(jti[:]),
	})
	if err != nil {
		return "", err
	}
	encoding := base64.RawURLEncoding
	unsigned := encoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`)) + "." + encoding.EncodeToString(jsonBody)
	mac := hmac.New(sha256.New, a.secret)
	_, _ = mac.Write([]byte(unsigned))
	return unsigned + "." + encoding.EncodeToString(mac.Sum(nil)), nil
}

func (a *API) cookie(w http.ResponseWriter, r *http.Request, name, value, path string, lifetime time.Duration) {
	_, proto := a.clientIP(r)
	http.SetCookie(w, &http.Cookie{Name: name, Value: value, Path: path, HttpOnly: true, Secure: proto == "https",
		SameSite: http.SameSiteLaxMode, MaxAge: int(lifetime / time.Second)})
}

func (a *API) session(w http.ResponseWriter, r *http.Request, u loginUser, mfa bool) {
	access, err := a.issueToken(u.ID, "access", accessLifetime)
	if err != nil {
		internalError(w, err)
		return
	}
	refresh, err := a.issueToken(u.ID, "refresh", refreshLifetime)
	if err != nil {
		internalError(w, err)
		return
	}
	if !mfa {
		if _, err := a.db.ExecContext(r.Context(), "UPDATE users SET last_login=current_date WHERE id=$1", u.ID); err != nil {
			internalError(w, err)
			return
		}
	}
	a.cookie(w, r, "access_token", access, "/", accessLifetime)
	a.cookie(w, r, "refresh_token", refresh, "/", refreshLifetime)
	a.cookie(w, r, pendingCookie, "", "/api/v1/auth/", -time.Second)
	if mfa {
		send(w, 200, map[string]any{"success": true, "status": true, "user": u})
		return
	}
	send(w, 200, map[string]any{"success": true, "user": u, "message": "Login done successfully !"})
}

func validEmail(email string) bool {
	address, err := mail.ParseAddress(email)
	return err == nil && address.Address == email && len(email) <= 254
}

func (a *API) login(w http.ResponseWriter, r *http.Request) {
	var input struct{ Email, Password string }
	r.Body = http.MaxBytesReader(w, r.Body, 16<<10)
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		send(w, 400, map[string]any{"success": false, "errors": map[string][]string{"non_field_errors": {"Invalid JSON request."}}})
		return
	}
	input.Email = strings.TrimSpace(input.Email)
	input.Password = strings.TrimSpace(input.Password)
	fields := make(map[string][]string)
	if !validEmail(input.Email) {
		fields["email"] = []string{"Enter a valid email address."}
	}
	if input.Password == "" {
		fields["password"] = []string{"This field may not be blank."}
	}
	if len(fields) > 0 {
		send(w, 400, map[string]any{"success": false, "errors": fields})
		return
	}
	u, err := readLoginUser(a.db.QueryRowContext(r.Context(), "SELECT "+loginColumns+" FROM users WHERE email=$1 AND is_active", input.Email))
	if errors.Is(err, sql.ErrNoRows) {
		// Match the work Django performs for an unknown account.
		pbkdf2.Key([]byte(input.Password), []byte("spiderwall-login"), passwordIterations, sha256.Size, sha256.New)
	} else if err != nil {
		internalError(w, err)
		return
	}
	if err == nil {
		matches, _ := djangoPassword(input.Password, u.password)
		if matches {
			if !u.mfa {
				a.session(w, r, u, false)
				return
			}
			token, err := a.issueToken(u.ID, "mfa", pendingLifetime)
			if err != nil {
				internalError(w, err)
				return
			}
			a.cookie(w, r, pendingCookie, token, "/api/v1/auth/", pendingLifetime)
			send(w, 200, map[string]any{"success": true, "two_factor_enable": true, "email": u.Email})
			return
		}
	}
	send(w, 200, map[string]any{"success": false, "message": "Email or password is incorrect"})
}

func totpMatches(secret, code string, now time.Time) bool {
	if len(code) != 6 {
		return false
	}
	secret = strings.ToUpper(strings.TrimRight(secret, "="))
	key, err := base32.StdEncoding.WithPadding(base32.NoPadding).DecodeString(secret)
	if err != nil || len(key) == 0 {
		return false
	}
	var counter [8]byte
	binary.BigEndian.PutUint64(counter[:], uint64(now.Unix()/30))
	mac := hmac.New(sha1.New, key)
	_, _ = mac.Write(counter[:])
	digest := mac.Sum(nil)
	offset := digest[len(digest)-1] & 15
	value := (binary.BigEndian.Uint32(digest[offset:offset+4]) & 0x7fffffff) % 1000000
	return subtle.ConstantTimeCompare([]byte(fmt.Sprintf("%06d", value)), []byte(code)) == 1
}

func (a *API) verifyMFA(w http.ResponseWriter, r *http.Request, recovery bool) {
	invalid := func() { send(w, 200, map[string]any{"success": false, "message": "Please provide correct data"}) }
	cookie, err := r.Cookie(pendingCookie)
	if err != nil {
		invalid()
		return
	}
	id, err := tokenUser(a.secret, cookie.Value, "mfa", time.Now().Unix())
	if err != nil {
		invalid()
		return
	}
	var input struct{ Email, Code string }
	r.Body = http.MaxBytesReader(w, r.Body, 16<<10)
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil || input.Email == "" || input.Code == "" {
		invalid()
		return
	}

	tx, err := a.db.BeginTx(r.Context(), nil)
	if err != nil {
		internalError(w, err)
		return
	}
	defer tx.Rollback()
	u, err := readLoginUser(tx.QueryRowContext(r.Context(), "SELECT "+loginColumns+" FROM users WHERE id=$1 AND email=$2 AND is_active AND two_factor_enabled FOR UPDATE", id, input.Email))
	if errors.Is(err, sql.ErrNoRows) {
		invalid()
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	if recovery {
		var codes []string
		if u.recovery == nil || json.Unmarshal([]byte(*u.recovery), &codes) != nil {
			invalid()
			return
		}
		index := -1
		for i, code := range codes {
			if subtle.ConstantTimeCompare([]byte(code), []byte(input.Code)) == 1 {
				index = i
				break
			}
		}
		if index == -1 {
			invalid()
			return
		}
		data, err := json.Marshal(append(codes[:index], codes[index+1:]...))
		if err != nil {
			internalError(w, err)
			return
		}
		if _, err := tx.ExecContext(r.Context(), "UPDATE users SET two_factor_recovery_codes=$2 WHERE id=$1", id, string(data)); err != nil {
			internalError(w, err)
			return
		}
	} else if u.otp == nil || !totpMatches(*u.otp, input.Code, time.Now()) {
		invalid()
		return
	}
	if _, err := tx.ExecContext(r.Context(), "UPDATE users SET last_login=current_date WHERE id=$1", id); err != nil {
		internalError(w, err)
		return
	}
	if err := tx.Commit(); err != nil {
		internalError(w, err)
		return
	}
	a.session(w, r, u, true)
}

func (a *API) refresh(w http.ResponseWriter, r *http.Request) {
	invalid := func() { send(w, 401, map[string]any{"success": false, "message": "Please login in to system."}) }
	cookie, err := r.Cookie("refresh_token")
	if err != nil {
		invalid()
		return
	}
	id, err := tokenUser(a.secret, cookie.Value, "refresh", time.Now().Unix())
	if err != nil {
		invalid()
		return
	}
	var active bool
	if err := a.db.QueryRowContext(r.Context(), "SELECT EXISTS(SELECT 1 FROM users WHERE id=$1 AND is_active)", id).Scan(&active); err != nil {
		internalError(w, err)
		return
	}
	if !active {
		invalid()
		return
	}
	token, err := a.issueToken(id, "access", accessLifetime)
	if err != nil {
		internalError(w, err)
		return
	}
	a.cookie(w, r, "access_token", token, "/", accessLifetime)
	send(w, 200, map[string]any{"success": true, "message": "token refreshed!"})
}
