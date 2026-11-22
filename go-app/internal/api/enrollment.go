package api

import (
	"crypto/rand"
	"encoding/base32"
	"encoding/json"
	"net/http"
	"net/url"
	"time"
)

func (a *API) enrollment(w http.ResponseWriter, r *http.Request, u user, confirm bool) {
	var input struct {
		Status *bool  `json:"status"`
		Code   string `json:"code"`
	}
	reject := func(status int, message string) {
		send(w, status, map[string]any{"success": false, "message": message})
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&input); err != nil {
		reject(400, "Invalid JSON request.")
		return
	}
	if !confirm && input.Status == nil {
		reject(400, "status is required.")
		return
	}
	if confirm && input.Code == "" {
		reject(400, "Verification code is required.")
		return
	}
	ctx := r.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		internalError(w, err)
		return
	}
	defer tx.Rollback()
	var enabled bool
	var secret *string
	if err := tx.QueryRowContext(ctx, "SELECT two_factor_enabled,two_factor_secret FROM users WHERE id=$1 FOR UPDATE", u.ID).Scan(&enabled, &secret); err != nil {
		internalError(w, err)
		return
	}
	out := map[string]any{"success": true}
	var action string
	var details map[string]any
	switch {
	case confirm:
		if secret == nil || *secret == "" {
			reject(400, "Two factor authentication has not been initialized.")
			return
		}
		if !totpMatches(*secret, input.Code, time.Now()) {
			if err := a.accountAudit(r, tx, u, "security_event", "Failed two factor authentication verification.", map[string]string{"security_action": "two_factor_verify_failed"}); err != nil {
				internalError(w, err)
				return
			}
			if err := tx.Commit(); err != nil {
				internalError(w, err)
				return
			}
			reject(400, "Invalid verification code.")
			return
		}
		codes := make([]string, 10)
		for i := range codes {
			codes[i], err = randomHex(8)
			if err != nil {
				internalError(w, err)
				return
			}
		}
		codesJSON, _ := json.Marshal(codes)
		_, err = tx.ExecContext(ctx, "UPDATE users SET two_factor_enabled=true,two_factor_confirmed_at=current_date,two_factor_recovery_codes=$2 WHERE id=$1", u.ID, string(codesJSON))
		out["message"] = "Two factor enabled successfully!"
		out["recovery_codes"] = string(codesJSON)
		action = "two_factor_verify"
		details = map[string]any{"two_factor_confirmed": true, "recovery_codes_generated": true}
	case *input.Status:
		if enabled {
			send(w, 200, map[string]any{"success": true, "status": true, "message": "Two factor authentication is already enabled."})
			return
		}
		var raw [20]byte
		if _, err := rand.Read(raw[:]); err != nil {
			internalError(w, err)
			return
		}
		value := base32.StdEncoding.EncodeToString(raw[:])
		_, err = tx.ExecContext(ctx, "UPDATE users SET two_factor_secret=$2 WHERE id=$1", u.ID, value)
		provision := url.URL{Scheme: "otpauth", Host: "totp", Path: "/WAF:" + u.Email, RawQuery: url.Values{"secret": {value}, "issuer": {"WAF"}}.Encode()}
		out["secret"], out["status"], out["url"] = value, true, provision.String()
		action = "two_factor_enable"
		details = map[string]any{"two_factor_enabled": false}
	default:
		_, err = tx.ExecContext(ctx, "UPDATE users SET two_factor_enabled=false,two_factor_secret=NULL,two_factor_confirmed_at=NULL,two_factor_recovery_codes=NULL WHERE id=$1", u.ID)
		out["status"], out["message"] = false, "Two factor authentication disabled successfully!"
		action = "two_factor_disable"
		details = map[string]any{"two_factor_enabled": false}
	}
	if err != nil {
		internalError(w, err)
		return
	}
	details["security_action"] = action
	if err := a.accountAudit(r, tx, u, "update", "User changed two factor authentication.", details); err != nil {
		internalError(w, err)
		return
	}
	if err := tx.Commit(); err != nil {
		internalError(w, err)
		return
	}
	send(w, 200, out)
}
