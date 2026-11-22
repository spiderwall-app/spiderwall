package api

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"unicode/utf8"

	"github.com/lib/pq"
)

type domain struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	Origin    string `json:"origin"`
	Active    bool   `json:"is_active"`
	User      *int64 `json:"user,omitempty"`
	CreatedBy *int64 `json:"created_by,omitempty"`
	UpdatedBy *int64 `json:"updated_by"`
}

const domainColumns = "id,name,origin,is_active,user_id,created_by_id,updated_by_id"

func scanDomain(row interface{ Scan(...any) error }) (domain, error) {
	var d domain
	err := row.Scan(&d.ID, &d.Name, &d.Origin, &d.Active, &d.User, &d.CreatedBy, &d.UpdatedBy)
	return d, err
}

func (d domain) detail() domain {
	d.User, d.CreatedBy = nil, nil
	return d
}

func (a *API) listDomains(w http.ResponseWriter, r *http.Request, u user) {
	if a.resourcePage(w, r, "domains", "SELECT id,name,origin,is_active,user_id AS \"user\",created_by_id AS created_by,updated_by_id AS updated_by FROM domains WHERE ($1 OR user_id=$2)", u.admin(), u.ID) {
		return
	}
	rows, err := a.db.QueryContext(r.Context(), `SELECT `+domainColumns+` FROM domains WHERE ($1 OR user_id=$2) ORDER BY id`, u.admin(), u.ID)
	if err != nil {
		internalError(w, err)
		return
	}
	defer rows.Close()
	items := make([]domain, 0)
	for rows.Next() {
		d, err := scanDomain(rows)
		if err != nil {
			internalError(w, err)
			return
		}
		items = append(items, d)
	}
	if err := rows.Err(); err != nil {
		internalError(w, err)
		return
	}
	send(w, 200, map[string]any{"success": true, "data": items})
}

func (a *API) getDomain(w http.ResponseWriter, r *http.Request, u user, id int64) {
	d, err := scanDomain(a.db.QueryRowContext(r.Context(), `SELECT `+domainColumns+` FROM domains WHERE id=$1 AND ($2 OR user_id=$3)`, id, u.admin(), u.ID))
	if domainError(w, err) {
		return
	}
	send(w, 200, map[string]any{"success": true, "data": d.detail()})
}

type domainInput struct {
	Name   *string `json:"name"`
	Origin *string `json:"origin"`
	Active *bool   `json:"is_active"`
}

func decodeDomain(w http.ResponseWriter, r *http.Request) (domainInput, map[string][]string) {
	var input domainInput
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	decoder := json.NewDecoder(r.Body)
	if err := decoder.Decode(&input); err != nil {
		return input, map[string][]string{"non_field_errors": {"Invalid JSON request."}}
	}
	if err := decoder.Decode(new(any)); err != io.EOF {
		return input, map[string][]string{"non_field_errors": {"Invalid JSON request."}}
	}
	errs := make(map[string][]string)
	for key, value := range map[string]*string{"name": input.Name, "origin": input.Origin} {
		if value == nil {
			if r.Method != http.MethodPatch {
				errs[key] = []string{"This field is required."}
			}
			continue
		}
		*value = strings.TrimSpace(*value)
		limit := 100
		if key == "origin" {
			limit = 255
		}
		switch {
		case *value == "":
			errs[key] = []string{"This field may not be blank."}
		case strings.ContainsRune(*value, 0):
			errs[key] = []string{"Null characters are not allowed."}
		case utf8.RuneCountInString(*value) > limit:
			errs[key] = []string{fmt.Sprintf("Ensure this field has no more than %d characters.", limit)}
		}
	}
	if input.Origin != nil && errs["origin"] == nil {
		target, err := url.Parse(*input.Origin)
		if err != nil || target.Hostname() == "" || target.User != nil || target.Fragment != "" || (target.Scheme != "http" && target.Scheme != "https") {
			errs["origin"] = []string{"Enter a valid HTTP or HTTPS origin."}
		}
	}
	return input, errs
}

func (a *API) writeDomain(w http.ResponseWriter, r *http.Request, u user, id int64) {
	input, validation := decodeDomain(w, r)
	if len(validation) > 0 {
		invalidDomain(w, id, validation)
		return
	}
	ctx := r.Context()
	if id != 0 && input.Name != nil && domainError(w, a.ensureDNSRecords(ctx)) {
		return
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if domainError(w, err) {
		return
	}
	defer tx.Rollback()
	var previous, current domain
	var message string
	status := http.StatusOK
	ip, _ := a.clientIP(r)
	if id == 0 {
		current, err = scanDomain(tx.QueryRowContext(ctx, `INSERT INTO domains
			(name,origin,is_active,user_id,created_by_id,updated_at,created_at)
			VALUES ($1,$2,COALESCE($3,true),$4,$4,now(),now()) RETURNING `+domainColumns,
			input.Name, input.Origin, input.Active, u.ID))
		if writeError(w, id, err) {
			return
		}
		err = recordAudit(ctx, tx, ip, u, current.ID, &current.ID, "Create", "Domain created by "+u.Name, current)
		status = http.StatusCreated
		message = "Domain created successfully!"
	} else {
		previous, err = scanDomain(tx.QueryRowContext(ctx, `SELECT `+domainColumns+` FROM domains
			WHERE id=$1 AND ($2 OR user_id=$3) FOR UPDATE`, id, u.admin(), u.ID))
		if domainError(w, err) {
			return
		}
		if input.Name != nil && !strings.EqualFold(strings.TrimSuffix(previous.Name, "."), strings.TrimSuffix(*input.Name, ".")) {
			var hasDNS bool
			if domainError(w, tx.QueryRowContext(ctx, "SELECT EXISTS (SELECT 1 FROM spiderwall_dns_record WHERE domain_id=$1)", id).Scan(&hasDNS)) {
				return
			}
			if hasDNS {
				invalidDomain(w, id, map[string][]string{"name": {"Remove the saved DNS records before renaming this domain."}})
				return
			}
		}
		current, err = scanDomain(tx.QueryRowContext(ctx, `UPDATE domains SET name=COALESCE($2,name),
			origin=COALESCE($3,origin),is_active=COALESCE($4,is_active),updated_by_id=$5,updated_at=now()
			WHERE id=$1 RETURNING `+domainColumns, id, input.Name, input.Origin, input.Active, u.ID))
		if writeError(w, id, err) {
			return
		}
		auditMessage := "Domain " + current.Name + " updated by " + u.Name
		err = recordAudit(ctx, tx, ip, u, id, nil, "update", auditMessage, previous)
		if err == nil {
			err = recordAudit(ctx, tx, ip, u, id, nil, "update", auditMessage, map[string]domain{"original_data": previous, "updated_data": current})
		}
		current = current.detail()
		message = "Domain information updated successfully!"
	}
	if domainError(w, err) || domainError(w, tx.Commit()) {
		return
	}
	send(w, status, map[string]any{"success": true, "message": message, "data": current})
}

func recordAudit(ctx context.Context, tx *sql.Tx, ip string, u user, id int64, domainID *int64, action, message string, details any) error {
	raw, err := json.Marshal(details)
	if err != nil {
		return err
	}
	_, err = tx.ExecContext(ctx, `INSERT INTO audit_audit
		(ip_address,domain_id,object_type,object_id,message,action,details,created_by_id,updated_by_id,created_at,updated_at)
		VALUES ($1,$2,'Domain',$3,$4,$5,$6,$7,$7,current_date,current_date)`, ip, domainID, id, message, action, string(raw), u.ID)
	return err
}

func domainError(w http.ResponseWriter, err error) bool {
	if errors.Is(err, sql.ErrNoRows) {
		send(w, http.StatusNotFound, map[string]string{"detail": "No Domain matches the given query."})
	} else if err != nil {
		internalError(w, err)
	}
	return err != nil
}

func writeError(w http.ResponseWriter, id int64, err error) bool {
	var databaseError *pq.Error
	if errors.As(err, &databaseError) && databaseError.Code == "23505" {
		invalidDomain(w, id, map[string][]string{"name": {"domain with this name already exists."}})
		return true
	}
	return domainError(w, err)
}

func invalidDomain(w http.ResponseWriter, id int64, validation map[string][]string) {
	if id == 0 {
		send(w, http.StatusBadRequest, map[string]any{"success": false, "errors": validation, "message": "Please provide correct data."})
		return
	}
	send(w, http.StatusBadRequest, validation)
}

func (a *API) deleteDomain(w http.ResponseWriter, r *http.Request, u user, id int64) {
	ctx := r.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if domainError(w, err) {
		return
	}
	defer tx.Rollback()
	d, err := scanDomain(tx.QueryRowContext(ctx, "SELECT "+domainColumns+" FROM domains WHERE id=$1 AND ($2 OR user_id=$3) FOR UPDATE", id, u.admin(), u.ID))
	if domainError(w, err) {
		return
	}

	if domainError(w, deleteDomains(ctx, tx, []int64{id})) {
		return
	}
	ip, _ := a.clientIP(r)
	if err := recordAudit(ctx, tx, ip, u, id, nil, "deleted", "Domain "+d.Name+" deleted by "+u.Name, map[string]any{"id": id, "name": d.Name}); domainError(w, err) {
		return
	}
	if domainError(w, tx.Commit()) {
		return
	}
	send(w, 200, map[string]any{"success": true, "message": "Domain deleted successfully"})
}

func deleteDomains(ctx context.Context, tx *sql.Tx, ids []int64) error {
	if len(ids) == 0 {
		return nil
	}
	// Django applies its CASCADE relationships in the ORM. Delete the
	// dependent rows in the same transaction as the domain and audit entry.
	for _, query := range []string{
		"DELETE FROM alert_alerthistory WHERE alert_id IN (SELECT id FROM alert_alert WHERE domain_id=ANY($1))",
		"DELETE FROM challenge_captcha_challengeattempt WHERE session_id IN (SELECT id FROM challenge_captcha_challengesession WHERE domain_id=ANY($1))",
		"DELETE FROM alert_alert WHERE domain_id=ANY($1)",
		"DELETE FROM audit_audit WHERE domain_id=ANY($1)",
		"DELETE FROM challenge_captcha_challengesession WHERE domain_id=ANY($1)",
		"DELETE FROM domain_policy_domainpolicy WHERE domain_id=ANY($1)",
		"DELETE FROM incident_incident WHERE domain_id=ANY($1)",
		"DELETE FROM ip_reputation_ipreputation WHERE domain_id=ANY($1)",
		"DELETE FROM ips_ipaddress WHERE domain_id=ANY($1)",
		"DELETE FROM logs WHERE domain_id=ANY($1)",
		"DELETE FROM rate_limit_ratelimitviolation WHERE domain_id=ANY($1)",
		"DELETE FROM rate_limit_ratelimit WHERE domain_id=ANY($1)",
		"DELETE FROM domains WHERE id=ANY($1)",
	} {
		if _, err := tx.ExecContext(ctx, query, pq.Array(ids)); err != nil {
			return err
		}
	}
	return nil
}
