package api

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
)

type pageRequest struct {
	number int
	size   int
}

func readPage(r *http.Request) (pageRequest, bool, bool) {
	values := r.URL.Query()
	if !values.Has("page") && !values.Has("page_size") {
		return pageRequest{}, false, true
	}
	p := pageRequest{number: 1, size: 10}
	for _, field := range []struct {
		key string
		dst *int
		max int
	}{{"page", &p.number, 1000000}, {"page_size", &p.size, 100}} {
		if values.Has(field.key) {
			n, err := strconv.Atoi(values.Get(field.key))
			if err != nil || n < 1 || n > field.max {
				return p, true, false
			}
			*field.dst = n
		}
	}
	return p, true, true
}

func (a *API) recordPage(w http.ResponseWriter, r *http.Request, q recordQuery, columns, kind string, p pageRequest) {
	spec := recordSpecs[kind]
	order := spec.order
	if order == "" {
		order = "x.id DESC"
		switch kind {
		case "alerts", "notifications", "api-key":
			order = "x.created_at DESC,x.id DESC"
		case "audits", "domains":
			order = "x.id"
		case "models":
			order = "x.version DESC,x.id DESC"
		case "geo":
			order = "x.updated_at DESC,x.id DESC"
		}
	}
	if column, ok := recordSortColumns[kind][r.URL.Query().Get("sort")]; ok {
		dir := "ASC"
		if r.URL.Query().Get("direction") == "desc" {
			dir = "DESC"
		}
		order = column + " " + dir + " NULLS LAST,x.id DESC"
	}
	n := len(q.args)
	meta := "'{}'::jsonb"
	if kind == "geo" {
		meta = `jsonb_build_object('countries',(SELECT jsonb_agg(DISTINCT country ORDER BY country) FROM geoip_geoip WHERE country<>''))`
	}
	if kind == "threat-intelligence" {
		meta = `(SELECT jsonb_build_object(
			'active',count(*) FILTER (WHERE x.active),
			'high_risk',count(*) FILTER (WHERE x.risk_score>=80),
			'botnets',count(*) FILTER (WHERE upper(x.category)='BOTNET'))
			FROM ` + q.from + q.whereSQL() + `) || jsonb_build_object(
			'categories', (SELECT jsonb_agg(DISTINCT category ORDER BY category) FROM threat_intelligence_threatintelligence WHERE category<>''),
			'sources', (SELECT jsonb_agg(DISTINCT source ORDER BY source) FROM threat_intelligence_threatintelligence WHERE source<>''))`
	}
	query := "SELECT (" + q.selectSQL("count(*)") + "), COALESCE((SELECT jsonb_agg(item) FROM (" +
		q.selectSQL(columns) + " ORDER BY " + order + fmt.Sprintf(" LIMIT $%d OFFSET $%d", n+1, n+2) +
		") item),'[]'::jsonb), " + meta
	var total int64
	var data, metadata json.RawMessage
	err := a.db.QueryRowContext(r.Context(), query, append(q.args, p.size, (p.number-1)*p.size)...).Scan(&total, &data, &metadata)
	if configDBError(w, err, "Records") {
		return
	}
	send(w, 200, map[string]any{"success": true, "data": data, "total": total, "page": p.number, "page_size": p.size, "meta": metadata})
}

var recordSortColumns = map[string]map[string]string{
	"logs":           {"created_at": "x.created_at", "ip": "x.ip", "url": "split_part(x.url,'?',1)", "status_code": "x.status_code", "risk_score": "x.risk_score", "method": "x.method", "action": "x.action", "attack": "x.attack", "attack_type": "x.attack_type"},
	"challenges":     {"created_at": "x.created_at", "ip_address": "x.ip_address", "passed": "x.passed", "expires_at": "x.expires_at", "domain_name": "d.name", "attempts_count": "(SELECT count(*) FROM challenge_captcha_challengeattempt a WHERE a.session_id=x.id)"},
	"ip-reputations": {"reputation_score": "x.reputation_score", "ip_address": "x.ip_address", "trust_score": "x.trust_score", "attack_count": "x.attack_count", "blocked_count": "x.blocked_count", "total_request": "x.total_request", "last_seen": "x.last_seen", "blacklist": "x.is_blacklisted", "is_blacklisted": "x.is_blacklisted", "challenge_count": "x.challenge_count"},
	"incidents":      {"created_at": "x.created_at", "title": "x.title", "source_ip": "x.source_ip", "severity": "x.severity", "status": "x.status", "resolved_at": "x.resolved_at"},
	"violations":     {"created_at": "x.created_at", "route": "x.route", "domain": "d.name", "ip_address": "x.ip_address", "request_count": "x.request_count"},
	"alerts":         {"title": "x.title", "severity": "x.serverity", "status": "x.status", "source_ip": "x.source_ip", "risk_score": "x.risk_score", "created_at": "x.created_at"},
	"notifications":  {"title": "x.title", "notification_type": "x.notification_type", "status": "x.is_read", "created_at": "x.created_at"},
	"audits":         {"id": "x.id", "ip": "x.ip_address", "date": "x.created_at", "message": "x.message", "ip_address": "x.ip_address", "domain": "x.domain", "object_type": "x.object_type", "action": "x.action", "created_at": "x.created_at", "updated_at": "x.updated_at"},
	"domains":        {"name": "x.name", "origin": "x.origin", "status": "x.is_active"},
	"accounts":       {"name": "x.name", "org_name": "x.org_name", "is_active": "x.is_active"},
	"models":         {"version": "x.version", "accuracy": "x.accuracy", "percision": "x.percision", "recall": "x.recall", "trained_at": "x.trained_at", "status": "x.is_active"},
	"geo":            {"ip_address": "x.ip_address", "country": "x.country", "city": "x.city", "asn": "x.asn", "isp": "x.isp", "updated_at": "x.updated_at"},
	"ip":             {"ip_address": "x.ip_address", "domain": "x.domain->>'name'", "action": "x.action", "blocked": "x.blocked"},
	"rate-limit":     {"domain": "x.domain_name", "route": "x.route", "limit": "x.request", "window": "x.second", "per_second": "x.request::numeric/NULLIF(x.second,0)", "status": "x.enabled"},
	"rule-group":     {"name": "x.name", "description": "x.description", "rules_count": "x.rules_count", "status": "x.enabled"},
	"rule":           {"name": "x.name", "group": "x.group_name", "status": "x.enabled"},
	"api-key":        {"name": "x.name", "key": "x.key_preview", "active": "x.active", "expires_date": "x.expires_date", "created_at": "x.created_at"},
}

type listFilters struct {
	search string
	text   map[string]string
	flags  map[string]string
}

var resourceFilters = map[string]listFilters{
	"domains":    {search: "concat_ws(' ',x.name,x.origin)", flags: map[string]string{"active": "x.is_active"}},
	"accounts":   {search: "concat_ws(' ',x.name,x.email)", flags: map[string]string{"active": "x.is_active", "verified": "x.is_verified"}},
	"models":     {search: "x.version::text", flags: map[string]string{"active": "x.is_active"}},
	"geo":        {search: "concat_ws(' ',x.ip_address,x.country,x.city)", text: map[string]string{"country": "x.country"}},
	"ip":         {search: "concat_ws(' ',x.ip_address,x.domain->>'name')", text: map[string]string{"action": "x.action"}, flags: map[string]string{"blocked": "x.blocked"}},
	"rate-limit": {search: "concat_ws(' ',x.route,x.domain_name)", text: map[string]string{"unit": "x.time_unit"}, flags: map[string]string{"active": "x.enabled"}},
	"rule-group": {search: "concat_ws(' ',x.name,x.description)", flags: map[string]string{"active": "x.enabled"}},
	"rule":       {search: "concat_ws(' ',x.name,x.group_name)", flags: map[string]string{"active": "x.enabled"}},
	"api-key":    {search: "concat_ws(' ',x.name,x.key_preview)", flags: map[string]string{"active": "x.active"}},
}

func (a *API) resourcePage(w http.ResponseWriter, r *http.Request, kind, query string, args ...any) bool {
	page, requested, valid := readPage(r)
	if !requested {
		return false
	}
	if !valid {
		configError(w, 400, "Invalid page or page size.")
		return true
	}
	q := recordQuery{from: "(" + query + ") x", args: args}
	values := r.URL.Query()
	filters := resourceFilters[kind]
	if search := strings.TrimSpace(values.Get("search")); search != "" {
		q.filter("strpos(lower("+filters.search+"),lower($%d))>0", search)
	}
	for key, column := range filters.text {
		if value := values.Get(key); value != "" && value != "all" {
			q.filter(column+"=$%d", value)
		}
	}
	for key, column := range filters.flags {
		if value := values.Get(key); value == "true" || value == "false" {
			q.filter(column+"=$%d", value == "true")
		}
	}
	a.recordPage(w, r, q, "x.*", kind, page)
	return true
}
