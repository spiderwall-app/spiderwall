package api

import (
	"encoding/json"
	"io"
	"net/http"
	"net/url"
	"strings"

	"spiderwall/app/internal/rules"
)

func (a *API) domainRules(w http.ResponseWriter, r *http.Request, u user, id int64) {
	ctx := r.Context()
	allowed, err := configExists(r, a.db, u, id)
	if configDBError(w, err, "Domain rules") {
		return
	}
	if !allowed {
		configError(w, 404, "Domain not found.")
		return
	}
	const current = "COALESCE(to_jsonb(d)->'custom_security_rules','[]'::jsonb)"
	var raw []byte
	var revision string
	w.Header().Set("Cache-Control", "no-store")
	if r.Method == http.MethodGet {
		err := a.db.QueryRowContext(ctx, "SELECT "+current+",md5(("+current+")::text) FROM domains d WHERE id=$1", id).Scan(&raw, &revision)
		if !configDBError(w, err, "Domain rules") {
			configData(w, 200, map[string]any{"rules": json.RawMessage(raw), "revision": revision}, "")
		}
		return
	}
	if origin := r.Header.Get("Origin"); origin != "" {
		target, err := url.Parse(origin)
		_, proto := a.clientIP(r)
		if err != nil || !strings.EqualFold(target.Host, r.Host) || target.Scheme != proto {
			configError(w, 403, "Rule changes require a same-origin request.")
			return
		}
	}
	var input struct {
		Rules    []rules.DomainRule `json:"rules"`
		Revision string             `json:"revision"`
	}
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 192<<10))
	dec.DisallowUnknownFields()
	if dec.Decode(&input) != nil || dec.Decode(new(any)) != io.EOF || len(input.Revision) != 32 {
		configError(w, 400, "Invalid rule request.")
		return
	}
	if err := rules.NormalizeDomainRules(input.Rules); err != nil {
		configError(w, 400, err.Error())
		return
	}
	var exists bool
	err = a.db.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM pg_attribute
		WHERE attrelid='domains'::regclass AND attname='custom_security_rules' AND NOT attisdropped)`).Scan(&exists)
	if configDBError(w, err, "Domain rules") {
		return
	}
	if !exists {
		_, err = a.db.ExecContext(ctx, "ALTER TABLE domains ADD COLUMN IF NOT EXISTS custom_security_rules jsonb NOT NULL DEFAULT '[]'::jsonb")
		if configDBError(w, err, "Domain rules") {
			return
		}
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if configDBError(w, err, "Domain rules") {
		return
	}
	defer tx.Rollback()
	raw, err = json.Marshal(input.Rules)
	if configDBError(w, err, "Domain rules") {
		return
	}
	result, err := tx.ExecContext(ctx, `UPDATE domains SET custom_security_rules=$2
		WHERE id=$1 AND ($3 OR user_id=$4) AND md5(custom_security_rules::text)=$5`, id, string(raw), u.admin(), u.ID, input.Revision)
	if configDBError(w, err, "Domain rules") {
		return
	}
	n, err := result.RowsAffected()
	if configDBError(w, err, "Domain rules") {
		return
	}
	if n == 0 {
		configError(w, 409, "Rules changed since you opened this page. Reload them and try again.")
		return
	}
	err = tx.QueryRowContext(ctx, "SELECT md5(custom_security_rules::text) FROM domains WHERE id=$1", id).Scan(&revision)
	if configDBError(w, err, "Domain rules") {
		return
	}
	ip, _ := a.clientIP(r)
	if configDBError(w, recordAudit(ctx, tx, ip, u, id, &id, "update", "Custom security rules saved", input.Rules), "Domain rules") ||
		configDBError(w, tx.Commit(), "Domain rules") {
		return
	}
	configData(w, 200, map[string]any{"rules": input.Rules, "revision": revision}, "Security rules saved.")
}
