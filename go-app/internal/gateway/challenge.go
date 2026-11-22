package gateway

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math/big"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
)

const challengePrefix = "spiderwall:challenge:"
const passPrefix = "spiderwall:challenge-pass:"
const redirectPrefix = "spiderwall:challenge-redirect:"

var validToken = regexp.MustCompile(`^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`)

func answerHash(answer string) string {
	sum := sha256.Sum256([]byte(strings.TrimSpace(answer)))
	return hex.EncodeToString(sum[:])
}

func (a *app) createChallenge(w http.ResponseWriter, r *http.Request, d domain, ip, reason string) {
	ctx := r.Context()
	token, err := newChallengeToken()
	if err != nil {
		unavailable(w, err)
		return
	}
	count, err := incrementRate.Run(ctx, a.redis, []string{"spiderwall:challenge-issue:" + strconv.FormatInt(d.ID, 10) + ":" + ip}, 300).Int64()
	if err != nil {
		unavailable(w, err)
		return
	}
	if count > 12 {
		w.Header().Set("Retry-After", "300")
		jsonResponse(w, 429, map[string]any{"error": "Too many challenges"})
		return
	}
	number, err := rand.Int(rand.Reader, big.NewInt(900000))
	if err != nil {
		unavailable(w, err)
		return
	}
	code := fmt.Sprint(100000 + number.Int64())
	key := challengePrefix + token
	_, err = a.redis.TxPipelined(ctx, func(p redis.Pipeliner) error {
		p.HSet(ctx, key, "domain_id", d.ID, "ip", ip, "answer_hash", answerHash(code), "code", code, "passed", 0, "agent", answerHash(r.UserAgent()), "version", "image-v1")
		if reason == "UNDER_ATTACK_MODE" {
			p.HSet(ctx, key, "browser_check", "1")
		}
		p.Expire(ctx, key, 5*time.Minute)
		p.Set(ctx, redirectPrefix+token, r.URL.RequestURI(), 5*time.Minute)
		return nil
	})
	if err != nil {
		unavailable(w, err)
		return
	}
	if _, err := a.db.ExecContext(ctx, `INSERT INTO challenge_captcha_challengesession
		(token, ip_address, domain_id, passed, expires_at, created_at)
		VALUES ($1,$2,$3,false,now()+interval '5 minutes',now())`, token, ip, d.ID); err != nil {
		unavailable(w, err)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	if r.Method == http.MethodGet {
		if reason == "UNDER_ATTACK_MODE" {
			renderBrowserChallenge(w, http.StatusForbidden, token)
		} else {
			renderChallenge(w, http.StatusForbidden, token, code)
		}
		return
	}
	jsonResponse(w, 403, map[string]any{"challenge": true, "challenge_url": "/_spiderwall/challenge?token=" + token, "reason": reason, "message": "Security challenge required"})
}

func (a *app) showChallenge(w http.ResponseWriter, r *http.Request, d domain, ip string) {
	if r.Method != http.MethodGet {
		w.Header().Set("Allow", "GET")
		w.WriteHeader(405)
		return
	}
	token := r.URL.Query().Get("token")
	data, err := a.challengeData(r, token, d, ip)
	if err != nil {
		unavailable(w, err)
		return
	}
	if data["code"] == "" {
		renderChallengeMessage(w, http.StatusBadRequest, "", "", "This verification expired. Return to the site to request a new code.")
		return
	}
	if data["browser_check"] == "1" && r.URL.Query().Get("method") != "image" {
		renderBrowserChallenge(w, http.StatusOK, token)
		return
	}
	renderChallenge(w, http.StatusOK, token, data["code"])
}

func (a *app) challengeData(r *http.Request, token string, d domain, ip string) (map[string]string, error) {
	if !validToken.MatchString(token) {
		return nil, nil
	}
	data, err := a.redis.HGetAll(r.Context(), challengePrefix+token).Result()
	if err != nil || data["domain_id"] != fmt.Sprint(d.ID) || data["ip"] != ip || data["agent"] != answerHash(r.UserAgent()) || data["version"] != "image-v1" {
		return nil, err
	}
	return data, nil
}

func (a *app) challengePassed(r *http.Request, d domain, ip string, allowBrowser bool) (bool, error) {
	cookie, err := r.Cookie("spiderwall_challenge")
	if err != nil || len(cookie.Value) > 64 {
		return false, nil
	}
	data, err := a.redis.HGetAll(r.Context(), passPrefix+cookie.Value).Result()
	return data["domain_id"] == fmt.Sprint(d.ID) && data["ip"] == ip && data["passed"] == "1" &&
		data["agent"] == answerHash(r.UserAgent()) &&
		(data["verification"] == "image-v1" || allowBrowser && data["verification"] == "browser-v1"), err
}

var consumeChallenge = redis.NewScript(`
if redis.call('HGET',KEYS[1],'answer_hash') ~= ARGV[1] then return 0 end
redis.call('HSET',KEYS[2],'domain_id',ARGV[2],'ip',ARGV[3],'passed','1','verification',ARGV[5],'agent',ARGV[4])
redis.call('EXPIRE',KEYS[2],1800)
redis.call('DEL',KEYS[1],KEYS[3])
return 1
`)

var countChallengeAttempt = redis.NewScript(`
if redis.call('HGET',KEYS[1],'answer_hash') ~= ARGV[1] then return 0 end
if tonumber(redis.call('HGET',KEYS[1],'attempts') or '0') >= 5 then return 0 end
redis.call('HINCRBY',KEYS[1],'attempts',1)
return 1
`)

func (a *app) verifyChallenge(w http.ResponseWriter, r *http.Request, d domain, ip, proto string) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", "POST")
		w.WriteHeader(405)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	var input struct {
		Token        string `json:"token"`
		Answer       string `json:"answer"`
		BrowserProof string `json:"browser_proof"`
	}
	form := !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json")
	if form {
		if err := r.ParseForm(); err == nil {
			input.Token, input.Answer = r.PostForm.Get("token"), r.PostForm.Get("answer")
			input.BrowserProof = r.PostForm.Get("browser_proof")
		}
	} else if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		jsonResponse(w, 400, map[string]any{"success": false, "message": "Invalid challenge data"})
		return
	}
	data, err := a.challengeData(r, input.Token, d, ip)
	if err != nil {
		unavailable(w, err)
		return
	}
	if storedHash := data["answer_hash"]; storedHash != "" {
		ok, err := countChallengeAttempt.Run(r.Context(), a.redis, []string{challengePrefix + input.Token}, storedHash).Int()
		if err != nil {
			unavailable(w, err)
			return
		}
		if ok != 1 {
			if form {
				renderChallengeMessage(w, http.StatusTooManyRequests, "", "", "Too many attempts. Return to the site to request a new code.")
				return
			}
			jsonResponse(w, 429, map[string]any{"success": false, "message": "Challenge attempt limit reached. Request a new challenge."})
			return
		}
	}
	proof := data["answer_hash"]
	valid := subtle.ConstantTimeCompare([]byte(answerHash(input.Answer)), []byte(proof)) == 1
	verification := "image-v1"
	if input.BrowserProof != "" && data["browser_check"] == "1" {
		valid = validBrowserProof(input.Token, input.BrowserProof)
		verification = "browser-v1"
	}
	if !valid {
		if data["answer_hash"] != "" {
			if _, err := a.db.ExecContext(r.Context(), `INSERT INTO challenge_captcha_challengeattempt (session_id,success,user_agent,created_at)
				SELECT id,false,$4,now() FROM challenge_captcha_challengesession
				WHERE token=$1 AND domain_id=$2 AND ip_address=$3 AND NOT passed AND expires_at>now()`,
				input.Token, d.ID, ip, r.UserAgent()); err != nil {
				log.Printf("failed challenge attempt: %v", err)
			}
		}
		if form {
			if data["code"] == "" {
				renderChallengeMessage(w, http.StatusBadRequest, "", "", "This verification expired. Return to the site to request a new code.")
			} else if input.BrowserProof != "" {
				renderChallengeMessage(w, http.StatusBadRequest, input.Token, data["code"], "The browser check did not complete. Use the verification code below.")
			} else {
				renderChallengeMessage(w, http.StatusBadRequest, input.Token, data["code"], "That code did not match. Enter the six digits and try again.")
			}
			return
		}
		jsonResponse(w, 400, map[string]any{"success": false, "message": "Invalid CAPTCHA"})
		return
	}
	ctx := r.Context()
	verified, err := a.recordChallengeVerification(ctx, input.Token, d.ID, ip, r.UserAgent())
	if err != nil {
		unavailable(w, err)
		return
	}
	if !verified {
		jsonResponse(w, 400, map[string]any{"success": false, "message": "Challenge expired"})
		return
	}
	pass := make([]byte, 32)
	if _, err := rand.Read(pass); err != nil {
		unavailable(w, err)
		return
	}
	passToken := hex.EncodeToString(pass)
	redirectKey := redirectPrefix + input.Token
	redirect, err := a.redis.Get(ctx, redirectKey).Result()
	if err != nil && !errors.Is(err, redis.Nil) {
		unavailable(w, err)
		return
	}
	if !strings.HasPrefix(redirect, "/") || strings.HasPrefix(redirect, "//") || strings.Contains(redirect, "\\") || (r.URL.Path == redirect) {
		redirect = "/"
	}
	consumed, err := consumeChallenge.Run(ctx, a.redis, []string{challengePrefix + input.Token, passPrefix + passToken, redirectKey}, proof, d.ID, ip, answerHash(r.UserAgent()), verification).Int()
	if err != nil {
		unavailable(w, err)
		return
	}
	if consumed != 1 {
		jsonResponse(w, 400, map[string]any{"success": false, "message": "Challenge expired"})
		return
	}
	http.SetCookie(w, &http.Cookie{Name: "spiderwall_challenge", Value: passToken, Path: "/", MaxAge: 1800, HttpOnly: true, Secure: proto == "https", SameSite: http.SameSiteLaxMode})
	if form {
		http.Redirect(w, r, redirect, 303)
		return
	}
	jsonResponse(w, 200, map[string]any{"success": true, "redirect": redirect})
}

func newChallengeToken() (string, error) {
	var raw [16]byte
	if _, err := rand.Read(raw[:]); err != nil {
		return "", err
	}
	raw[6] = raw[6]&0x0f | 0x40
	raw[8] = raw[8]&0x3f | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", raw[:4], raw[4:6], raw[6:8], raw[8:10], raw[10:]), nil
}

func (a *app) recordChallengeVerification(ctx context.Context, token string, domainID int64, ip, userAgent string) (bool, error) {
	var verified bool
	err := a.db.QueryRowContext(ctx, `
		WITH updated AS (
			UPDATE challenge_captcha_challengesession SET passed=true
			WHERE token=$1 AND domain_id=$2 AND ip_address=$3 AND expires_at>now() AND NOT passed
			RETURNING id
		), attempt AS (
			INSERT INTO challenge_captcha_challengeattempt (session_id, success, user_agent, created_at)
			SELECT id,true,$4,now() FROM updated RETURNING id
		)
		SELECT EXISTS(SELECT 1 FROM attempt) OR EXISTS (
			SELECT 1 FROM challenge_captcha_challengesession
			WHERE token=$1 AND domain_id=$2 AND ip_address=$3 AND expires_at>now() AND passed
		)`, token, domainID, ip, userAgent).Scan(&verified)
	return verified, err
}
