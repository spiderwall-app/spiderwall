package api

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"time"
)

const keyProjection = `SELECT x.id,x.name,u.name AS "user",left(x.key,6)||'...'||right(x.key,4) AS key_preview,
	x.active,x.expires_date,x.created_at FROM api_management_apikey x LEFT JOIN users u ON u.id=x.user_id`
const serviceProjection = `SELECT id,name,service_type,is_active,last_used_at,created_at FROM service_auth_internalservice`

func newCredential(prefix string) (string, error) {
	var secret [32]byte
	if _, err := rand.Read(secret[:]); err != nil {
		return "", err
	}
	return prefix + base64.RawURLEncoding.EncodeToString(secret[:]), nil
}

func txJSON(ctx context.Context, tx *sql.Tx, query string, args ...any) (json.RawMessage, error) {
	var data []byte
	err := tx.QueryRowContext(ctx, "SELECT to_jsonb(item) FROM ("+query+") item", args...).Scan(&data)
	return json.RawMessage(data), err
}

func (a *API) securityCredentials(w http.ResponseWriter, r *http.Request, u user, route securityRoute) {
	// A credential can authenticate ordinary API requests. Accessing or
	// minting credentials requires a session token.
	token, _ := credentials(r)
	if token == "" {
		configError(w, 403, "Sign in to manage credentials.")
		return
	}
	if route.kind == "service" {
		a.internalService(w, r, u, route)
		return
	}
	ctx := r.Context()
	const keyScope = " WHERE ($1 OR x.user_id=$2) AND ($3=0 OR x.id=$3)"
	if r.Method == "GET" || r.Method == "HEAD" {
		if route.id == 0 && a.resourcePage(w, r, "api-key", keyProjection+keyScope, u.admin(), u.ID, route.id) {
			return
		}
		raw, err := configRows(ctx, a.db, keyProjection+keyScope+" ORDER BY x.created_at DESC,x.id DESC", route.id == 0, u.admin(), u.ID, route.id)
		if configDBError(w, err, "API key") {
			return
		}
		configData(w, 200, raw, "")
		return
	}
	var name string
	var hasExpiry bool
	var expiry any
	create := route.id == 0
	if create || r.Method == "PATCH" || r.Method == "PUT" {
		input, err := readConfig(w, r)
		if err != nil {
			configError(w, 400, "Invalid JSON request.")
			return
		}
		if value, ok := input["name"]; ok || create {
			var valid bool
			name, valid = textField(value, 100, false)
			if !valid {
				invalidDomain(w, 0, map[string][]string{"name": {"Enter a valid name."}})
				return
			}
		}
		if value, ok := input["expires_date"]; ok {
			hasExpiry = true
			if value != nil {
				date, ok := value.(string)
				if _, err := time.Parse("2006-01-02", date); !ok || err != nil {
					invalidDomain(w, 0, map[string][]string{"expires_date": {"Enter a valid date."}})
					return
				}
				expiry = date
			}
		}
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if configDBError(w, err, "API key") {
		return
	}
	defer tx.Rollback()
	id := route.id
	var raw json.RawMessage
	if !create {
		raw, err = txJSON(ctx, tx, keyProjection+keyScope+" FOR UPDATE OF x", u.admin(), u.ID, id)
		if configDBError(w, err, "API key") {
			return
		}
	}
	var secret string
	action, status := "update", 200
	switch {
	case create:
		action, status = "create", 201
		secret, err = newCredential("")
		if err == nil {
			err = tx.QueryRowContext(ctx, `INSERT INTO api_management_apikey(name,active,expires_date,key,user_id,created_at)
				VALUES($1,true,$2,$3,$4,now()) RETURNING id`, name, expiry, secret, u.ID).Scan(&id)
		}
	case r.Method == "DELETE":
		action = "delete"
		_, err = tx.ExecContext(ctx, "DELETE FROM api_management_apikey WHERE id=$1", id)
	case route.action == "regenerate":
		action = "regenerate"
		secret, err = newCredential("")
		if err == nil {
			_, err = tx.ExecContext(ctx, "UPDATE api_management_apikey SET key=$2 WHERE id=$1", id, secret)
		}
	case route.action == "activate" || route.action == "deactivate":
		action = route.action
		_, err = tx.ExecContext(ctx, "UPDATE api_management_apikey SET active=$2 WHERE id=$1", id, action == "activate")
	default:
		_, err = tx.ExecContext(ctx, `UPDATE api_management_apikey SET name=COALESCE(NULLIF($2,''),name),
			expires_date=CASE WHEN $3 THEN $4::date ELSE expires_date END WHERE id=$1`, id, name, hasExpiry, expiry)
	}
	if configDBError(w, err, "API key") {
		return
	}
	if action != "delete" {
		raw, err = txJSON(ctx, tx, keyProjection+" WHERE x.id=$1", id)
		if configDBError(w, err, "API key") {
			return
		}
	}
	message := "API key " + map[string]string{"update": "updated", "create": "created", "delete": "deleted", "regenerate": "regenerated", "activate": "activated", "deactivate": "deactivated"}[action] + "."
	if configDBError(w, a.configAudit(r, tx, u, id, "APIKey", action, message, raw), "API key") || configDBError(w, tx.Commit(), "API key") {
		return
	}
	if action == "delete" || action == "activate" || action == "deactivate" {
		send(w, 200, map[string]any{"success": true, "message": message})
		return
	}
	if secret != "" {
		result, err := decodeStored(raw)
		if configDBError(w, err, "API key") {
			return
		}
		result["key"] = secret
		delete(result, "key_preview")
		configData(w, status, result, message)
		return
	}
	configData(w, status, raw, message)
}

func (a *API) internalService(w http.ResponseWriter, r *http.Request, u user, route securityRoute) {
	ctx := r.Context()
	if route.action == "" {
		raw, err := configRows(ctx, a.db, serviceProjection+" ORDER BY id DESC", true)
		if configDBError(w, err, "Service") {
			return
		}
		configData(w, 200, raw, "")
		return
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if configDBError(w, err, "Service") {
		return
	}
	defer tx.Rollback()
	id := route.id
	secret := ""
	action := route.action
	if action == "create" {
		input, err := readConfig(w, r)
		if err != nil {
			configError(w, 400, "Invalid JSON request.")
			return
		}
		name, ok := textField(input["name"], 100, false)
		kind, _ := textField(input["service_type"], 20, false)
		if !ok || !map[string]bool{"proxy": true, "waf": true, "logger": true, "ai": true, "other": true}[kind] {
			configError(w, 400, "A valid name and service_type are required.")
			return
		}
		secret, err = newCredential("sw_internal_")
		if configDBError(w, err, "Service") {
			return
		}
		digest := sha256.Sum256([]byte(secret))
		err = tx.QueryRowContext(ctx, `INSERT INTO service_auth_internalservice(name,service_type,key_hash,is_active,created_at,updated_at)
			VALUES($1,$2,$3,true,now(),now()) RETURNING id`, name, kind, hex.EncodeToString(digest[:])).Scan(&id)
		if duplicateKey(err) {
			invalidDomain(w, 0, map[string][]string{"name": {"A service with this name already exists."}})
			return
		}
		if configDBError(w, err, "Service") {
			return
		}
	} else {
		var current bool
		if err := tx.QueryRowContext(ctx, "SELECT is_active FROM service_auth_internalservice WHERE id=$1 FOR UPDATE", id).Scan(&current); configDBError(w, err, "Service") {
			return
		}
		if current == (action == "enable") {
			send(w, 200, map[string]any{"success": true, "message": "Service is already " + action + "d."})
			return
		}
		if _, err := tx.ExecContext(ctx, "UPDATE service_auth_internalservice SET is_active=$2,updated_at=now() WHERE id=$1", id, action == "enable"); configDBError(w, err, "Service") {
			return
		}
	}
	raw, err := txJSON(ctx, tx, serviceProjection+" WHERE id=$1", id)
	if configDBError(w, err, "Service") {
		return
	}
	message := "Service " + map[string]string{"create": "created", "enable": "enabled", "disable": "disabled"}[action] + " successfully."
	if configDBError(w, a.configAudit(r, tx, u, id, "InternalService", action, message, raw), "Service") || configDBError(w, tx.Commit(), "Service") {
		return
	}
	if action == "create" {
		send(w, 201, map[string]any{"success": true, "message": "Internal service created successfully.", "service": raw, "internal_key": secret, "warning": "Store this key securely. It will not be shown again."})
		return
	}
	configData(w, 200, raw, message)
}
