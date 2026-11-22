package api

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/netip"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/lib/pq"

	"spiderwall/app/internal/rules"
)

type securityRoute struct {
	kind, action string
	id, domain   int64
	ip           string
}

func positiveID(s string) int64 {
	if strings.Trim(s, "0123456789") != "" {
		return 0
	}
	id, err := strconv.ParseInt(s, 10, 64)
	if err != nil || id < 1 {
		return 0
	}
	return id
}

func securityEndpoint(method, path string) securityRoute {
	tail, ok := strings.CutPrefix(path, "/api/v1/")
	if !ok {
		return securityRoute{}
	}
	p := strings.Split(strings.Trim(tail, "/"), "/")
	read := method == "GET" || method == "HEAD"
	var route securityRoute
	switch p[0] {
	case "rule", "rate-limit":
		route.kind = p[0]
		p = p[1:]
		if route.kind == "rule" && len(p) > 0 && p[0] == "group" {
			route.kind = "rule-group"
			p = p[1:]
		}
		if len(p) == 0 && (read || method == "POST") {
			return route
		}
		if len(p) == 1 {
			if route.kind == "rate-limit" && p[0] == "internal" && read {
				route.action = "internal"
				return route
			}
			route.id = positiveID(p[0])
			if route.id > 0 && (read || method == "PUT" || method == "PATCH" || method == "DELETE") {
				return route
			}
		}
	case "domains":
		if len(p) == 3 && p[2] == "active-model" && positiveID(p[1]) > 0 && method == http.MethodGet {
			return securityRoute{kind: "domain-model", domain: positiveID(p[1])}
		}
		if len(p) == 3 && p[2] == "temporary-bans" && positiveID(p[1]) > 0 && (method == http.MethodGet || method == http.MethodDelete) {
			return securityRoute{kind: "temporary-bans", domain: positiveID(p[1])}
		}
		if len(p) == 3 && p[2] == "security-rules" && positiveID(p[1]) > 0 && (method == http.MethodGet || method == http.MethodPut) {
			return securityRoute{kind: "domain-rules", domain: positiveID(p[1])}
		}
	case "domain-policies":
		if len(p) == 3 && method == http.MethodPost && p[2] == "reset-cache" && positiveID(p[1]) > 0 {
			return securityRoute{kind: "reset-domain-cache", domain: positiveID(p[1])}
		}
		if len(p) == 2 && (read || method == "PUT" || method == "PATCH") && positiveID(p[1]) > 0 {
			return securityRoute{kind: "policy", domain: positiveID(p[1])}
		}
	case "ip-addresses":
		if len(p) == 2 && p[1] == "check" && method == "POST" {
			return securityRoute{kind: "ip", action: "check"}
		}
		if len(p) >= 3 && p[1] == "domains" && positiveID(p[2]) > 0 {
			if (len(p) == 3 && read) || (len(p) == 4 && p[3] == "create" && method == "POST") {
				return securityRoute{kind: "ip", domain: positiveID(p[2])}
			}
		}
		if len(p) >= 2 && positiveID(p[1]) > 0 &&
			((len(p) == 2 && read) || (len(p) == 3 && ((p[2] == "delete" && method == "DELETE") ||
				(p[2] == "update" && (method == "PUT" || method == "PATCH"))))) {
			return securityRoute{kind: "ip", id: positiveID(p[1])}
		}
	case "geo-ips":
		if len(p) == 1 && read {
			return securityRoute{kind: "geo"}
		}
		if len(p) == 2 && p[1] == "lookup" && method == "POST" {
			return securityRoute{kind: "geo", action: "lookup"}
		}
		if len(p) == 2 && read {
			return securityRoute{kind: "geo", ip: p[1]}
		}
	case "api-keys":
		if len(p) == 1 && (read || method == "POST") {
			return securityRoute{kind: "api-key"}
		}
		if len(p) >= 2 && positiveID(p[1]) > 0 {
			if len(p) == 2 && (read || method == "PUT" || method == "PATCH" || method == "DELETE") {
				return securityRoute{kind: "api-key", id: positiveID(p[1])}
			}
			if len(p) == 3 && method == "POST" && (p[2] == "activate" || p[2] == "deactivate" || p[2] == "regenerate") {
				return securityRoute{kind: "api-key", id: positiveID(p[1]), action: p[2]}
			}
		}
	case "internal-services":
		if len(p) == 1 && read {
			return securityRoute{kind: "service"}
		}
		if len(p) == 2 && p[1] == "create" && method == "POST" {
			return securityRoute{kind: "service", action: "create"}
		}
		if len(p) == 3 && positiveID(p[1]) > 0 && method == "POST" && (p[2] == "disable" || p[2] == "enable") {
			return securityRoute{kind: "service", id: positiveID(p[1]), action: p[2]}
		}
	}
	return securityRoute{}
}

type securityResource struct {
	table, label, columns, scope string
	fields                       []string
}

var configResources = map[string]securityResource{
	"rule-group": {"rule_engine_rulegroup", "Rule Group",
		"id,name,enabled,description,created_at,updated_at,created_by_id AS created_by,updated_by_id AS updated_by", "",
		[]string{"name", "description", "enabled"}},
	"rule": {"rule_engine_rule", "Rule",
		"id,name,pattern,enabled,score,action,group_id AS \"group\",(SELECT name FROM rule_engine_rulegroup WHERE id=x.group_id) AS group_name,created_at,updated_at,created_by_id AS created_by,updated_by_id AS updated_by", "",
		[]string{"name", "pattern", "enabled", "score", "action", "group_id"}},
	"rate-limit": {"rate_limit_ratelimit", "Rate limit",
		"id,route,time,second,request,time_unit,enabled,domain_id AS domain,created_at,updated_at", "domain_id",
		[]string{"route", "time", "request", "time_unit", "enabled", "domain_id", "second"}},
	"ip": {"ips_ipaddress", "IP address",
		"id,host(ip_address) AS ip_address,action,blocked,domain_id AS domain,created_at,updated_at,created_by_id AS created_by,updated_by_id AS updated_by", "domain_id",
		[]string{"ip_address", "action", "blocked", "domain_id"}},
}

func (a *API) securityConfig(w http.ResponseWriter, r *http.Request, u user, route securityRoute) {
	if (route.kind == "rule" || route.kind == "rule-group" || route.kind == "service") && !u.admin() {
		configError(w, 403, "Only administrators can access this configuration.")
		return
	}
	switch route.kind {
	case "domain-model":
		a.domainModel(w, r, u, route.domain)
	case "temporary-bans":
		a.temporaryBans(w, r, u, route.domain)
	case "domain-rules":
		a.domainRules(w, r, u, route.domain)
	case "reset-domain-cache":
		a.resetDomainCache(w, r, u, route.domain)
	case "policy":
		a.domainPolicy(w, r, u, route.domain)
	case "geo":
		a.geoConfiguration(w, r, route)
	case "api-key", "service":
		a.securityCredentials(w, r, u, route)
	default:
		if route.action == "check" {
			a.checkIPConfig(w, r, u)
			return
		}
		a.configResource(w, r, u, route, configResources[route.kind])
	}
}

// Config request fields are validated before constructing SQL. Database
// identifiers come only from the fixed resource definitions above.
func readConfig(w http.ResponseWriter, r *http.Request) (map[string]any, error) {
	d := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20))
	d.UseNumber()
	var data map[string]any
	if err := d.Decode(&data); err != nil || data == nil || d.Decode(new(any)) != io.EOF {
		return nil, errors.New("invalid JSON request")
	}
	return data, nil
}

func textField(v any, limit int, blank bool) (string, bool) {
	s, ok := v.(string)
	s = strings.TrimSpace(s)
	return s, ok && !strings.ContainsRune(s, 0) && (blank || s != "") && (limit == 0 || utf8.RuneCountInString(s) <= limit)
}

func integerField(v any, min, max int64) (int64, bool) {
	var value string
	switch t := v.(type) {
	case json.Number:
		value = t.String()
	case string:
		value = t
	default:
		return 0, false
	}
	n, err := strconv.ParseInt(value, 10, 64)
	return n, err == nil && n >= min && n <= max
}

func validIP(v any) (string, bool) {
	s, ok := textField(v, 64, false)
	if !ok {
		return "", false
	}
	ip, err := netip.ParseAddr(s)
	if err != nil || ip.Zone() != "" {
		return "", false
	}
	return ip.Unmap().String(), true
}

func decodeStored(raw []byte) (map[string]any, error) {
	var value map[string]any
	d := json.NewDecoder(bytes.NewReader(raw))
	d.UseNumber()
	err := d.Decode(&value)
	return value, err
}

func copyFields(dst, src map[string]any, fields ...string) {
	for _, field := range fields {
		if v, ok := src[field]; ok {
			dst[field] = v
		}
	}
}

func configValues(kind string, input, old map[string]any, did int64) (map[string]any, map[string][]string) {
	values := make(map[string]any)
	for k, v := range old {
		values[k] = v
	}
	errs := make(map[string][]string)
	bad := func(k, msg string) { errs[k] = []string{msg} }
	setText := func(k string, limit int, blank bool) {
		if raw, ok := input[k]; ok {
			values[k] = raw
		}
		s, ok := textField(values[k], limit, blank)
		if !ok {
			bad(k, "Enter a valid value.")
			return
		}
		values[k] = s
	}
	setInt := func(k string, min, max int64, defaultValue any) {
		if raw, ok := input[k]; ok {
			values[k] = raw
		}
		if _, ok := values[k]; !ok {
			values[k] = defaultValue
		}
		n, ok := integerField(values[k], min, max)
		if !ok {
			bad(k, "Enter a valid number.")
			return
		}
		values[k] = n
	}
	setBool := func(k string, fallback bool) {
		if raw, ok := input[k]; ok {
			values[k] = raw
		}
		if _, ok := values[k]; !ok {
			values[k] = fallback
		}
		if _, ok := values[k].(bool); !ok {
			bad(k, "Enter a valid boolean.")
		}
	}
	switch kind {
	case "rule", "rule-group":
		setText("name", 150, false)
		setBool("enabled", true)
		if kind == "rule-group" {
			if raw, ok := input["description"]; ok {
				values["description"] = raw
			}
			if values["description"] != nil {
				if s, ok := textField(values["description"], 0, true); ok {
					values["description"] = s
				} else {
					bad("description", "Enter valid text.")
				}
			}
			break
		}
		setText("pattern", 0, false)
		if pattern, ok := values["pattern"].(string); ok && errs["pattern"] == nil {
			if _, err := rules.Compile(pattern); err != nil {
				bad("pattern", "Enter a valid Go-compatible regular expression.")
			}
		}
		setInt("score", 0, 100, nil)
		if _, ok := values["action"]; !ok {
			values["action"] = "Block"
		}
		setText("action", 20, false)
		raw, ok := input["group"]
		if !ok {
			raw = values["group"]
		}
		if raw != nil {
			group, ok := integerField(raw, 1, math.MaxInt64)
			if !ok {
				bad("group", "Select a valid rule group.")
			} else {
				values["group_id"] = group
			}
		}
	case "rate-limit":
		if _, ok := values["route"]; !ok {
			values["route"] = "*"
		}
		setText("route", 255, false)
		setInt("time", 1, math.MaxInt32, json.Number("1"))
		setInt("request", 1, math.MaxInt32, json.Number("100"))
		setBool("enabled", true)
		if _, ok := values["time_unit"]; !ok {
			values["time_unit"] = "MINUTE"
		}
		setText("time_unit", 20, false)
		unit, _ := values["time_unit"].(string)
		seconds := map[string]int64{"SECOND": 1, "MINUTE": 60, "HOUR": 3600, "DAY": 86400}[unit]
		n, _ := values["time"].(int64)
		if seconds == 0 {
			bad("time_unit", "Select a valid time unit.")
		} else if n > math.MaxInt32/seconds {
			bad("time", "The time window is too large.")
		} else {
			values["second"] = n * seconds
		}
		setInt("domain", 1, math.MaxInt64, nil)
		values["domain_id"] = values["domain"]
	case "ip":
		if raw, ok := input["ip_address"]; ok {
			values["ip_address"] = raw
		}
		if address, ok := validIP(values["ip_address"]); ok {
			values["ip_address"] = address
		} else {
			bad("ip_address", "Enter a valid IP address.")
		}
		if _, ok := values["action"]; !ok {
			values["action"] = "DENY"
		}
		setText("action", 10, false)
		action, _ := values["action"].(string)
		if action != "DENY" && action != "ALLOW" {
			bad("action", "Select ALLOW or DENY.")
		}
		setBool("blocked", false)
		if action == "ALLOW" {
			values["blocked"] = false
		}
		if did != 0 {
			values["domain_id"] = did
		} else if n, ok := integerField(values["domain"], 1, math.MaxInt64); ok {
			values["domain_id"] = n
		}
	}
	return values, errs
}

func configError(w http.ResponseWriter, status int, message string) {
	send(w, status, map[string]any{"success": false, "message": message})
}

func configData(w http.ResponseWriter, status int, data any, message string) {
	out := map[string]any{"success": true, "data": data}
	if message != "" {
		out["message"] = message
	}
	send(w, status, out)
}

func configExists(r *http.Request, db interface {
	QueryRowContext(context.Context, string, ...any) *sql.Row
}, u user, id int64) (bool, error) {
	var allowed bool
	err := db.QueryRowContext(r.Context(), "SELECT EXISTS(SELECT 1 FROM domains WHERE id=$1 AND ($2 OR user_id=$3))", id, u.admin(), u.ID).Scan(&allowed)
	return allowed, err
}

func configRows(ctx context.Context, db *sql.DB, query string, list bool, args ...any) (json.RawMessage, error) {
	var raw []byte
	if list {
		query = "SELECT " + reportValue(array("", query))
	} else {
		query = "SELECT to_jsonb(item) FROM (" + query + ") AS item"
	}
	err := db.QueryRowContext(ctx, query, args...).Scan(&raw)
	return json.RawMessage(raw), err
}

func (a *API) configResource(w http.ResponseWriter, r *http.Request, u user, route securityRoute, c securityResource) {
	var domainID = route.domain
	if route.action == "internal" {
		domainID = positiveID(r.URL.Query().Get("domain"))
		if domainID == 0 {
			configError(w, 400, "Domain is required.")
			return
		}
	}
	if route.kind == "rate-limit" && route.id == 0 {
		if id := positiveID(r.URL.Query().Get("domain")); id != 0 {
			domainID = id
		}
	}
	query := "SELECT " + c.columns + " FROM " + c.table + " x"
	var params []any
	var filters []string
	if c.scope != "" {
		if domainID != 0 {
			ok, err := configExists(r, a.db, u, domainID)
			if err != nil {
				internalError(w, err)
				return
			}
			if !ok {
				configError(w, 404, "Domain not found.")
				return
			}
			params = append(params, domainID)
			filters = append(filters, "x.domain_id=$1")
		}
		if !u.admin() {
			params = append(params, u.ID)
			filters = append(filters, fmt.Sprintf("EXISTS(SELECT 1 FROM domains d WHERE d.id=x.domain_id AND d.user_id=$%d)", len(params)))
		}
	}
	if route.id != 0 {
		params = append(params, route.id)
		filters = append(filters, fmt.Sprintf("x.id=$%d", len(params)))
	}
	if route.action == "internal" {
		filters = append(filters, "x.enabled")
	}
	if len(filters) > 0 {
		query += " WHERE " + strings.Join(filters, " AND ")
	}
	if r.Method == "GET" || r.Method == "HEAD" {
		if route.id == 0 {
			pagedQuery := query
			switch route.kind {
			case "ip":
				pagedQuery = strings.Replace(pagedQuery, "domain_id", "(SELECT jsonb_build_object('id',d.id,'name',d.name) FROM domains d WHERE d.id=x.domain_id)", 1)
			case "rate-limit":
				pagedQuery = strings.Replace(pagedQuery, " FROM ", ",(SELECT d.name FROM domains d WHERE d.id=x.domain_id) AS domain_name FROM ", 1)
			case "rule-group":
				pagedQuery = strings.Replace(pagedQuery, " FROM ", ",(SELECT count(*) FROM rule_engine_rule r WHERE r.group_id=x.id) AS rules_count FROM ", 1)
			}
			if a.resourcePage(w, r, route.kind, pagedQuery, params...) {
				return
			}
		}
		raw, err := configRows(r.Context(), a.db, query+" ORDER BY x.id DESC", route.id == 0, params...)
		if configDBError(w, err, c.label) {
			return
		}
		configData(w, 200, raw, "")
		return
	}
	a.writeConfig(w, r, u, route, c, query, params)
}

func (a *API) writeConfig(w http.ResponseWriter, r *http.Request, u user, route securityRoute, c securityResource, query string, params []any) {
	ctx := r.Context()
	var input map[string]any
	if r.Method != "DELETE" {
		var err error
		input, err = readConfig(w, r)
		if err != nil {
			configError(w, 400, "Invalid JSON request.")
			return
		}
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if configDBError(w, err, c.label) {
		return
	}
	defer tx.Rollback()
	var old map[string]any
	id := route.id
	objectType := map[string]string{"rule": "Rule", "rule-group": "RuleGroup", "rate-limit": "RateLimit", "ip": "IPAddress"}[route.kind]
	if id != 0 {
		var raw []byte
		err = tx.QueryRowContext(ctx, "SELECT to_jsonb(item) FROM ("+query+" FOR UPDATE OF x) AS item", params...).Scan(&raw)
		if configDBError(w, err, c.label) {
			return
		}
		old, err = decodeStored(raw)
		if configDBError(w, err, c.label) {
			return
		}
	}
	if r.Method == "DELETE" {
		if route.kind == "rule-group" {
			if _, err := tx.ExecContext(ctx, "DELETE FROM rule_engine_rule WHERE group_id=$1", id); configDBError(w, err, c.label) {
				return
			}
		}
		if _, err := tx.ExecContext(ctx, "DELETE FROM "+c.table+" WHERE id=$1", id); configDBError(w, err, c.label) {
			return
		}
		if configDBError(w, a.configAudit(r, tx, u, id, objectType, "delete", c.label+" deleted.", old), c.label) || configDBError(w, tx.Commit(), c.label) {
			return
		}
		configData(w, 200, nil, c.label+" deleted successfully.")
		return
	}
	values, validation := configValues(route.kind, input, old, route.domain)
	if len(validation) > 0 {
		invalidDomain(w, 0, validation)
		return
	}
	if c.scope != "" {
		domainID, _ := values["domain_id"].(int64)
		ok, err := configExists(r, tx, u, domainID)
		if configDBError(w, err, c.label) {
			return
		}
		if !ok {
			configError(w, 404, "Domain not found.")
			return
		}
	}
	if group, ok := values["group_id"].(int64); ok {
		var exists bool
		err := tx.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM rule_engine_rulegroup WHERE id=$1)", group).Scan(&exists)
		if configDBError(w, err, c.label) {
			return
		}
		if !exists {
			invalidDomain(w, 0, map[string][]string{"group": {"Select a valid rule group."}})
			return
		}
	}
	args := make([]any, 0, len(c.fields)+2)
	columns := append([]string(nil), c.fields...)
	sets := make([]string, 0, len(columns)+3)
	for i, field := range columns {
		args = append(args, values[field])
		sets = append(sets, fmt.Sprintf("$%d", i+1))
	}
	if route.kind != "rate-limit" {
		who := "updated_by_id"
		if id == 0 {
			who = "created_by_id"
		}
		columns = append(columns, who)
		args = append(args, u.ID)
		sets = append(sets, fmt.Sprintf("$%d", len(args)))
	}
	stamp := "now()"
	if route.kind == "rule" || route.kind == "rule-group" {
		stamp = "current_date"
	}
	action, status := "update", 200
	if id == 0 {
		action, status = "create", 201
		columns = append(columns, "created_at", "updated_at")
		sets = append(sets, stamp, stamp)
		err = tx.QueryRowContext(ctx, "INSERT INTO "+c.table+"("+strings.Join(columns, ",")+") VALUES ("+
			strings.Join(sets, ",")+") RETURNING id", args...).Scan(&id)
	} else {
		for i, field := range columns {
			sets[i] = field + "=" + sets[i]
		}
		sets = append(sets, "updated_at="+stamp)
		args = append(args, id)
		_, err = tx.ExecContext(ctx, "UPDATE "+c.table+" SET "+strings.Join(sets, ",")+fmt.Sprintf(" WHERE id=$%d", len(args)), args...)
	}
	if duplicateKey(err) {
		key := "name"
		if route.kind == "ip" {
			key = "ip_address"
		}
		invalidDomain(w, 0, map[string][]string{key: {"A record with this value already exists."}})
		return
	}
	if configDBError(w, err, c.label) {
		return
	}
	var raw []byte
	err = tx.QueryRowContext(ctx, "SELECT to_jsonb(item) FROM (SELECT "+c.columns+" FROM "+c.table+" x WHERE id=$1) item", id).Scan(&raw)
	if configDBError(w, err, c.label) {
		return
	}
	message := c.label + " " + map[string]string{"create": "created", "update": "updated"}[action] + " successfully."
	if configDBError(w, a.configAudit(r, tx, u, id, objectType, action, message, json.RawMessage(raw)), c.label) || configDBError(w, tx.Commit(), c.label) {
		return
	}
	configData(w, status, json.RawMessage(raw), message)
}

func (a *API) configAudit(r *http.Request, tx *sql.Tx, u user, id int64, kind, action, message string, data any) error {
	body, err := json.Marshal(data)
	if err != nil {
		return err
	}
	ip, _ := a.clientIP(r)
	_, err = tx.ExecContext(r.Context(), `INSERT INTO audit_audit
		(ip_address,object_type,object_id,message,action,details,created_by_id,updated_by_id,created_at,updated_at)
		VALUES($1,$2,$3,$4,$5,$6,$7,$7,current_date,current_date)`, ip, kind, id, message, action, string(body), u.ID)
	return err
}

func configDBError(w http.ResponseWriter, err error, label string) bool {
	if errors.Is(err, sql.ErrNoRows) {
		configError(w, 404, label+" not found.")
	} else if err != nil {
		var pg *pq.Error
		if errors.As(err, &pg) && pg.Code == "23503" {
			configError(w, 409, "A related record changed. Reload the page and try again.")
		} else {
			internalError(w, err)
		}
	}
	return err != nil
}
