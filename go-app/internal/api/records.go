package api

import (
	"database/sql"
	"errors"
	"fmt"
	"math"
	"net/http"
	"strconv"
	"strings"
)

type recordRoute struct {
	kind, action string
	id           int64
}

func securityRecordRoute(method, path string) recordRoute {
	tail, ok := strings.CutPrefix(path, "/api/v1/")
	if !ok {
		return recordRoute{}
	}
	parts := strings.Split(strings.Trim(tail, "/"), "/")
	kind := parts[0]
	parts = parts[1:]
	if kind == "rate-limit" && len(parts) > 0 && parts[0] == "violation" {
		kind = "violations"
		parts = parts[1:]
	}
	read := method == "GET" || method == "HEAD"
	switch kind {
	case "logs", "incidents", "challenges", "ip-reputations", "threat-intelligence", "violations":
	default:
		return recordRoute{}
	}
	if len(parts) == 0 && (read || kind == "violations" && method == "POST") {
		return recordRoute{kind, "", 0}
	}
	if len(parts) == 1 {
		if id := positiveID(parts[0]); id != 0 && (read || (kind == "violations" && (method == "PUT" || method == "PATCH" || method == "DELETE"))) {
			return recordRoute{kind, "", id}
		}
		operations := map[string]string{
			"incidents/summary": "GET", "incidents/create": "POST", "challenges/check": "GET",
			"ip-reputations/lookup": "POST", "ip-reputations/security": "POST", "ip-reputations/record": "POST", "ip-reputations/event": "POST",
			"threat-intelligence/check": "POST", "threat-intelligence/create": "POST", "threat-intelligence/record": "POST",
		}
		expected := operations[kind+"/"+parts[0]]
		if expected == method || expected == "GET" && read {
			return recordRoute{kind, parts[0], 0}
		}
	}
	if len(parts) == 2 && method == "PATCH" {
		if id := positiveID(parts[0]); id != 0 {
			if kind == "logs" && parts[1] == "attack" || (kind == "incidents" || kind == "threat-intelligence") && parts[1] == "status" {
				return recordRoute{kind, parts[1], id}
			}
		}
	}
	return recordRoute{}
}

const logColumns = `x.id,host(x.ip) AS ip,jsonb_build_object('id',d.id,'name',d.name) AS domain,
	x.method,split_part(x.url,'?',1) AS url,x.status_code,x.response_time,x.request_size,x.response_size,x.action,x.risk_score,
	x.attack,x.attack_type,x.country,x.city,x.classification,x.created_at`
const logDetails = logColumns + `,x.content_type,x.length,
	x.sql_keyword_count,x.xss_keyword_count,x.traversal_count,x.special_char_count,x.encoded_char_count,x.payload_length,to_jsonb(x)->'decision_trace' AS decision_trace`
const incidentColumns = `x.id,x.domain_id AS domain,x.title,x.description,x.severity,x.status,host(x.source_ip) AS source_ip,x.created_at,x.resolved_at`
const challengeColumns = `x.id,x.token,host(x.ip_address) AS ip_address,jsonb_build_object('id',d.id,'name',d.name) AS domain,
	d.name AS domain_name,x.passed,x.expires_at,x.created_at,
	(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',a.id,'session',a.session_id,'success',a.success,
		'user_agent',a.user_agent,'created_at',a.created_at) ORDER BY a.created_at,a.id),'[]'::jsonb)
		FROM challenge_captcha_challengeattempt a WHERE a.session_id=x.id) AS attempts`
const reputationColumns = `x.id,host(x.ip_address) AS ip_address,x.domain_id,d.name AS domain_name,x.reputation_score,x.trust_score,
	x.attack_count,x.challenge_count,x.blocked_count,x.total_request,x.is_blacklisted,x.first_seen,x.last_seen,x.created_at,x.updated_at`
const threatColumns = `x.id,host(x.ip_address) AS ip_address,x.source,x.category,x.risk_score,x.description,x.active,x.first_seen,x.last_updated`
const violationColumns = `x.id,x.domain_id AS domain,host(x.ip_address) AS ip_address,x.route,x.request_count,x.created_at`

type recordSpec struct{ table, columns, label, plural, order string }

var recordSpecs = map[string]recordSpec{
	"logs":                {"logs", logColumns, "Log", "Logs", "x.created_at DESC,x.id DESC"},
	"incidents":           {"incident_incident", incidentColumns, "Incident", "Incidents", "x.created_at DESC,x.id DESC"},
	"challenges":          {"challenge_captcha_challengesession", challengeColumns, "Challenge", "Challenges", "x.created_at DESC,x.id DESC"},
	"ip-reputations":      {"ip_reputation_ipreputation", reputationColumns, "IP reputation", "IP reputations", "x.attack_count DESC,x.id DESC"},
	"threat-intelligence": {"threat_intelligence_threatintelligence", threatColumns, "Threat intelligence", "Threat intelligence", "x.risk_score DESC,x.last_updated DESC,x.id DESC"},
	"violations":          {"rate_limit_ratelimitviolation", violationColumns, "Rate limit violation", "Rate limit violations", "x.id"},
}

type recordQuery struct {
	from  string
	where []string
	args  []any
}

func (q *recordQuery) filter(expr string, value any) {
	q.args = append(q.args, value)
	q.where = append(q.where, fmt.Sprintf(expr, len(q.args)))
}

func (q recordQuery) selectSQL(columns string) string {
	return "SELECT " + columns + " FROM " + q.from + q.whereSQL()
}

func (q recordQuery) whereSQL() string {
	if len(q.where) > 0 {
		return " WHERE " + strings.Join(q.where, " AND ")
	}
	return ""
}

func newRecordQuery(kind string, u user, id int64) recordQuery {
	q := recordQuery{from: recordSpecs[kind].table + " x"}
	if kind != "threat-intelligence" {
		q.from += " LEFT JOIN domains d ON d.id=x.domain_id"
		if !u.admin() {
			q.filter("d.user_id=$%d", u.ID)
		}
	}
	if id != 0 {
		q.filter("x.id=$%d", id)
	}
	return q
}

func (a *API) securityRecords(w http.ResponseWriter, r *http.Request, u user, route recordRoute) {
	switch route.kind {
	case "challenges":
		if route.action == "check" {
			a.challengeStatus(w, r, u)
			return
		}
	case "incidents":
		switch route.action {
		case "summary":
			a.incidentSummary(w, r, u)
			return
		case "create":
			a.createIncident(w, r, u)
			return
		}
	case "ip-reputations":
		if route.action != "" {
			a.reputationAction(w, r, u, route.action)
			return
		}
	case "threat-intelligence":
		switch route.action {
		case "check", "create", "record":
			a.threatAction(w, r, u, route.action)
			return
		}
	case "violations":
		if r.Method != "GET" && r.Method != "HEAD" {
			a.writeViolation(w, r, u, route.id)
			return
		}
	}
	if r.Method == "PATCH" {
		a.updateRecord(w, r, u, route)
		return
	}
	a.readSecurityRecord(w, r, u, route)
}

func (a *API) readSecurityRecord(w http.ResponseWriter, r *http.Request, u user, route recordRoute) {
	spec := recordSpecs[route.kind]
	q := newRecordQuery(route.kind, u, route.id)
	columns, label := spec.columns, spec.label
	switch route.kind {
	case "incidents", "logs", "challenges", "ip-reputations", "violations":
		if id := positiveID(r.URL.Query().Get("domain")); id != 0 {
			q.filter("x.domain_id=$%d", id)
		}
	}
	if route.id == 0 {
		label = spec.plural
		filterRecords(&q, r, route.kind)
		page, requested, valid := readPage(r)
		if !valid {
			configError(w, 400, "Invalid page or page size.")
			return
		}
		if requested {
			a.recordPage(w, r, q, columns, route.kind, page)
			return
		}
	} else if route.kind == "logs" {
		columns = logDetails
	}
	raw, err := configRows(r.Context(), a.db, q.selectSQL(columns)+" ORDER BY "+spec.order, route.id == 0, q.args...)
	if configDBError(w, err, spec.label) {
		return
	}
	configData(w, 200, raw, label+" retrieved successfully.")
}

func filterRecords(q *recordQuery, r *http.Request, kind string) {
	values := r.URL.Query()
	if search := strings.TrimSpace(values.Get("search")); search != "" {
		fields := map[string]string{
			"logs":           "host(x.ip)||' '||coalesce(split_part(x.url,'?',1),'')||' '||coalesce(x.attack_type,'')",
			"challenges":     "host(x.ip_address)||' '||coalesce(d.name,'')",
			"ip-reputations": "host(x.ip_address)",
			"incidents":      "x.title||' '||coalesce(host(x.source_ip),'')",
			"violations":     "coalesce(host(x.ip_address),'')||' '||coalesce(x.route,'')||' '||coalesce(d.name,'')",
		}
		if expr := fields[kind]; expr != "" {
			q.filter("strpos(lower("+expr+"),lower($%d))>0", search)
		}
	}
	switch kind {
	case "logs":
		if attack := values.Get("attack"); attack == "true" || attack == "false" {
			q.filter("x.attack=$%d", attack == "true")
		}
		if action := values.Get("action"); action != "" && action != "all" {
			q.filter("x.action=$%d", action)
		}
	case "challenges":
		if passed := values.Get("passed"); passed == "true" || passed == "false" {
			q.filter("x.passed=$%d", passed == "true")
		}
	case "incidents":
		if x := values.Get("status"); x != "" && x != "all" {
			q.filter("x.status=$%d", x)
		}
		if x := values.Get("severity"); x != "" && x != "all" {
			q.filter("x.severity=$%d", x)
		}
	case "ip-reputations":
		if ip, ok := validIP(values.Get("ip")); ok {
			q.filter("x.ip_address=$%d", ip)
		}
		if block := values.Get("blacklisted"); block == "true" || block == "false" {
			q.filter("x.is_blacklisted=$%d", block == "true")
		}
	case "threat-intelligence":
		if ip := values.Get("ip"); ip != "" {
			q.filter("strpos(lower(host(x.ip_address)),lower($%d))>0", ip)
		}
		if src := values.Get("source"); src != "" {
			q.filter("lower(x.source)=lower($%d)", src)
		}
		if cat := values.Get("category"); cat != "" {
			q.filter("lower(x.category)=lower($%d)", cat)
		}
		if values.Has("active") {
			q.filter("x.active=$%d", strings.EqualFold(values.Get("active"), "true"))
		}
		if v, err := strconv.ParseInt(values.Get("min_risk"), 10, 32); err == nil {
			q.filter("x.risk_score>=$%d", v)
		}
		if v, err := strconv.ParseInt(values.Get("max_risk"), 10, 32); err == nil {
			q.filter("x.risk_score<=$%d", v)
		}
	}
}

func (a *API) updateRecord(w http.ResponseWriter, r *http.Request, u user, route recordRoute) {
	ctx := r.Context()
	spec := recordSpecs[route.kind]
	input, err := readConfig(w, r)
	if err != nil {
		configError(w, 400, "Invalid JSON request.")
		return
	}
	if route.kind == "threat-intelligence" && !u.admin() {
		configError(w, 403, "Only administrators can update threat intelligence.")
		return
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if configDBError(w, err, spec.label) {
		return
	}
	defer tx.Rollback()
	q := newRecordQuery(route.kind, u, route.id)
	columns := spec.columns
	if route.kind == "logs" {
		columns = logDetails
	}
	oldRaw, err := txJSON(ctx, tx, q.selectSQL(columns)+" FOR UPDATE OF x", q.args...)
	if configDBError(w, err, spec.label) {
		return
	}
	old, err := decodeStored(oldRaw)
	if configDBError(w, err, spec.label) {
		return
	}
	var action, message, objectType, update string
	var audit map[string]any
	var value any
	switch route.kind {
	case "logs":
		attack, ok := input["attack"].(bool)
		if !ok {
			configError(w, 400, "Attack must be true or false.")
			return
		}
		value = attack
		update = "UPDATE logs SET attack=$2 WHERE id=$1"
		action, message, objectType = "update_attack_status", "Log attack status updated successfully.", "Logs"
		audit = map[string]any{"log_id": route.id, "old_attack": old["attack"], "new_attack": attack}
	case "incidents":
		status, _ := input["status"].(string)
		if status != "OPEN" && status != "INVESTIGATING" && status != "RESOLVED" {
			configError(w, 400, "Invalid incident status.")
			return
		}
		if old["status"] == status {
			configData(w, 200, oldRaw, "Incident status is already set to this value.")
			return
		}
		value = status
		update = "UPDATE incident_incident SET status=$2::varchar,resolved_at=CASE WHEN $2::varchar='RESOLVED' THEN now() END WHERE id=$1"
		action, message, objectType = "update", "Incident status updated successfully.", "Incident"
		audit = map[string]any{"incident_id": route.id, "old_status": old["status"], "new_status": status, "domain_id": old["domain"]}
	case "threat-intelligence":
		active, ok := input["active"].(bool)
		if s, isString := input["active"].(string); isString {
			active, ok = strings.EqualFold(s, "true") || s == "1" || strings.EqualFold(s, "yes"), true
		}
		if !ok {
			configError(w, 400, "The active field must be a boolean.")
			return
		}
		value = active
		update = "UPDATE threat_intelligence_threatintelligence SET active=$2,last_updated=now() WHERE id=$1"
		action, message, objectType = "update", "Threat intelligence status updated successfully.", "ThreatIntelligence"
		audit = map[string]any{"old_active": old["active"], "new_active": active, "ip_address": old["ip_address"]}
	}
	if _, err := tx.ExecContext(ctx, update, route.id, value); configDBError(w, err, spec.label) {
		return
	}
	result, err := txJSON(ctx, tx, q.selectSQL(columns), q.args...)
	if configDBError(w, err, spec.label) || configDBError(w, a.configAudit(r, tx, u, route.id, objectType, action, message, audit), spec.label) || configDBError(w, tx.Commit(), spec.label) {
		return
	}
	configData(w, 200, result, message)
}

func (a *API) incidentSummary(w http.ResponseWriter, r *http.Request, u user) {
	q := newRecordQuery("incidents", u, 0)
	query := q.selectSQL(`count(*) AS total,jsonb_build_object('open',count(*) FILTER (WHERE x.status='OPEN'),
		'investigating',count(*) FILTER (WHERE x.status='INVESTIGATING'),'resolved',count(*) FILTER (WHERE x.status='RESOLVED')) AS status,
		jsonb_build_object('low',count(*) FILTER (WHERE x.severity='LOW'),'medium',count(*) FILTER (WHERE x.severity='MEDIUM'),
		'high',count(*) FILTER (WHERE x.severity='HIGH'),'critical',count(*) FILTER (WHERE x.severity='CRITICAL')) AS severity`)
	raw, err := configRows(r.Context(), a.db, query, false, q.args...)
	if configDBError(w, err, "Incident") {
		return
	}
	configData(w, 200, raw, "Incident summary retrieved successfully.")
}

func (a *API) createIncident(w http.ResponseWriter, r *http.Request, u user) {
	ctx := r.Context()
	input, err := readConfig(w, r)
	if err != nil {
		configError(w, 400, "Invalid JSON request.")
		return
	}
	domain, domainOK := integerField(input["domain"], 1, math.MaxInt64)
	title, titleOK := textField(input["title"], 100, false)
	ip, ipOK := validIP(input["source_ip"])
	severity, _ := input["severity"].(string)
	if input["severity"] == nil {
		severity = "LOW"
	}
	if !domainOK || !titleOK || !ipOK || (severity != "LOW" && severity != "MEDIUM" && severity != "HIGH" && severity != "CRITICAL") {
		configError(w, 400, "A valid domain, title, source IP, and severity are required.")
		return
	}
	var description any
	if value := input["description"]; value != nil {
		text, ok := textField(value, 0, true)
		if !ok {
			configError(w, 400, "Invalid incident description.")
			return
		}
		description = text
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if configDBError(w, err, "Incident") {
		return
	}
	defer tx.Rollback()
	allowed, err := configExists(r, tx, u, domain)
	if configDBError(w, err, "Domain") {
		return
	}
	if !allowed {
		configError(w, 404, "Domain not found.")
		return
	}
	var id int64
	err = tx.QueryRowContext(ctx, `INSERT INTO incident_incident(domain_id,source_ip,title,description,severity,status,created_at)
		VALUES($1,$2,$3,$4,$5,'OPEN',now()) RETURNING id`, domain, ip, title, description, severity).Scan(&id)
	if configDBError(w, err, "Incident") {
		return
	}
	result, err := txJSON(ctx, tx, "SELECT "+incidentColumns+" FROM incident_incident x WHERE id=$1", id)
	if configDBError(w, err, "Incident") || configDBError(w, a.configAudit(r, tx, u, id, "Incident", "create", "Incident created.", result), "Incident") ||
		configDBError(w, tx.Commit(), "Incident") {
		return
	}
	configData(w, 201, result, "Incident created successfully.")
}

func (a *API) challengeStatus(w http.ResponseWriter, r *http.Request, u user) {
	token := r.URL.Query().Get("token")
	if token == "" || len(token) > 36 {
		configError(w, 400, "A valid challenge token is required.")
		return
	}
	q := newRecordQuery("challenges", u, 0)
	q.filter("x.token::text=$%d", strings.ToLower(token))
	var passed, expired bool
	var expiry string
	err := a.db.QueryRowContext(r.Context(), q.selectSQL("x.passed,x.expires_at<=now(),x.expires_at::text"), q.args...).Scan(&passed, &expired, &expiry)
	if errors.Is(err, sql.ErrNoRows) {
		configError(w, 404, "Challenge not found.")
		return
	}
	if configDBError(w, err, "Challenge") {
		return
	}
	if expired {
		send(w, 400, map[string]any{"success": true, "verified": false, "message": "Challenge expired."})
		return
	}
	send(w, 200, map[string]any{"success": true, "verified": passed, "expires_at": expiry})
}

func (a *API) writeViolation(w http.ResponseWriter, r *http.Request, u user, id int64) {
	ctx := r.Context()
	var input map[string]any
	var err error
	if r.Method != "DELETE" {
		input, err = readConfig(w, r)
		if err != nil {
			configError(w, 400, "Invalid JSON request.")
			return
		}
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if configDBError(w, err, "Rate limit violation") {
		return
	}
	defer tx.Rollback()
	var values map[string]any
	if id != 0 {
		q := newRecordQuery("violations", u, id)
		raw, err := txJSON(ctx, tx, q.selectSQL(violationColumns)+" FOR UPDATE OF x", q.args...)
		if configDBError(w, err, "Rate limit violation") {
			return
		}
		values, err = decodeStored(raw)
		if configDBError(w, err, "Rate limit violation") {
			return
		}
		if r.Method == "DELETE" {
			if _, err := tx.ExecContext(ctx, "DELETE FROM rate_limit_ratelimitviolation WHERE id=$1", id); configDBError(w, err, "Rate limit violation") {
				return
			}
			if configDBError(w, a.configAudit(r, tx, u, id, "RateLimitViolation", "delete", "Rate limit violation deleted.", raw), "Rate limit violation") ||
				configDBError(w, tx.Commit(), "Rate limit violation") {
				return
			}
			send(w, 200, map[string]any{"success": true, "message": "Record has been deleted successfully!"})
			return
		}
	} else {
		values = make(map[string]any)
	}
	copyFields(values, input, "domain", "ip_address", "route", "request_count")
	domain, domainOK := integerField(values["domain"], 1, math.MaxInt64)
	count, countOK := integerField(values["request_count"], 0, math.MaxInt32)
	if !domainOK || !countOK {
		configError(w, 400, "A valid domain and request count are required.")
		return
	}
	var ip, route any
	if values["ip_address"] != nil {
		s, ok := validIP(values["ip_address"])
		if !ok {
			configError(w, 400, "Enter a valid IP address.")
			return
		}
		ip = s
	}
	if values["route"] != nil {
		s, ok := textField(values["route"], 255, true)
		if !ok {
			configError(w, 400, "Enter a valid route.")
			return
		}
		route = s
	}
	allowed, err := configExists(r, tx, u, domain)
	if configDBError(w, err, "Domain") {
		return
	}
	if !allowed {
		configError(w, 404, "Domain not found.")
		return
	}
	action, status := "update", 200
	if id == 0 {
		action, status = "create", 201
		err = tx.QueryRowContext(ctx, `INSERT INTO rate_limit_ratelimitviolation(domain_id,ip_address,route,request_count,created_at)
			VALUES($1,$2,$3,$4,now()) RETURNING id`, domain, ip, route, count).Scan(&id)
	} else {
		_, err = tx.ExecContext(ctx, `UPDATE rate_limit_ratelimitviolation SET domain_id=$2,ip_address=$3,route=$4,request_count=$5 WHERE id=$1`, id, domain, ip, route, count)
	}
	if configDBError(w, err, "Rate limit violation") {
		return
	}
	raw, err := txJSON(ctx, tx, "SELECT "+violationColumns+" FROM rate_limit_ratelimitviolation x WHERE id=$1", id)
	if configDBError(w, err, "Rate limit violation") || configDBError(w, a.configAudit(r, tx, u, id, "RateLimitViolation", action, "Rate limit violation saved.", raw), "Rate limit violation") ||
		configDBError(w, tx.Commit(), "Rate limit violation") {
		return
	}
	configData(w, status, raw, "")
}
