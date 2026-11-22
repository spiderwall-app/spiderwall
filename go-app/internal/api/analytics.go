package api

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"
)

type reportPart struct {
	name  string
	query string
	shape reportShape
}

type reportShape uint8

const (
	reportArray reportShape = iota
	reportSingle
	reportScalar
)

func object(name, query string) reportPart { return reportPart{name, query, reportSingle} }
func array(name, query string) reportPart  { return reportPart{name, query, reportArray} }

const logCounts = `count(*) AS total_requests,
	count(*) FILTER (WHERE NOT attack) AS clean_requests,
	count(*) FILTER (WHERE attack) AS attack_requests,
	count(*) FILTER (WHERE action IN ('block','blocked')) AS blocked_requests,
	count(*) FILTER (WHERE action='challenge') AS challenge_requests`

const averages = `COALESCE(avg(response_time),0) AS average_response_time,
	COALESCE(avg(risk_score),0) AS average_risk_score`
const hourLabel = `to_char(date_trunc('hour',created_at AT TIME ZONE 'UTC'),'YYYY-MM-DD HH24:MI')`

var domainReports = map[string][]reportPart{
	"overview": {object("", `SELECT `+logCounts+`, `+averages+`,
		COALESCE(avg(request_size),0) AS average_request_size, COALESCE(avg(response_size),0) AS average_response_size,
		count(DISTINCT ip) AS unique_ips, count(DISTINCT country)+CASE WHEN bool_or(country IS NULL) THEN 1 ELSE 0 END AS countries,
		max(created_at) AS last_request FROM traffic`)},
	"top-urls": {array("results", `SELECT url, `+logCounts+`, `+averages+`
		FROM traffic GROUP BY url ORDER BY total_requests DESC,url LIMIT (SELECT lim FROM options)`)},
	"url-details": {
		object("summary", `SELECT `+logCounts+`, `+averages+`,count(DISTINCT ip) AS unique_ips FROM traffic`),
		array("status_codes", `SELECT status_code,count(*) AS count FROM traffic GROUP BY status_code ORDER BY count DESC,status_code`),
		array("attack_types", `SELECT attack_type,count(*) AS count FROM traffic WHERE attack GROUP BY attack_type ORDER BY count DESC,attack_type`),
		array("countries", `SELECT country,count(*) AS requests FROM traffic GROUP BY country ORDER BY requests DESC,country LIMIT 10`),
		array("top_ips", `SELECT host(ip) AS ip_address,count(*) AS requests,count(*) FILTER (WHERE attack) AS attacks
			FROM traffic GROUP BY ip ORDER BY attacks DESC,ip LIMIT 10`),
	},
	"countries": {array("results", `SELECT country, `+logCounts+`,COALESCE(avg(risk_score),0) AS average_risk_score FROM traffic
		GROUP BY country ORDER BY attack_requests DESC,country LIMIT (SELECT lim FROM options)`)},
	"attack-types": {array("results", `SELECT attack_type,count(*) AS total,
		count(*) FILTER (WHERE action IN ('block','blocked')) AS blocked,
		count(*) FILTER (WHERE action='challenge') AS challenged,
		count(*) FILTER (WHERE lower(action)='allow') AS allowed,
		COALESCE(avg(risk_score),0) AS average_risk_score
		FROM traffic WHERE attack GROUP BY attack_type ORDER BY total DESC,attack_type LIMIT (SELECT lim FROM options)`)},
	"status-codes": {array("results", `SELECT status_code,count(*) AS total_requests,
		round(100.0*count(*)/sum(count(*)) OVER (),2) AS percentage
		FROM traffic GROUP BY status_code ORDER BY total_requests DESC,status_code LIMIT (SELECT lim FROM options)`)},
	"request-methods": {array("results", `SELECT method,count(*) AS total_requests,
		round(100.0*count(*)/sum(count(*)) OVER (),2) AS percentage,
		count(*) FILTER (WHERE attack) AS attack_requests,
		count(*) FILTER (WHERE action IN ('block','blocked')) AS blocked_requests
		FROM traffic GROUP BY method ORDER BY total_requests DESC,method LIMIT (SELECT lim FROM options)`)},
	"response-time": {
		object("summary", `SELECT avg(response_time) AS average_response_time,min(response_time) AS minimum_response_time,
			max(response_time) AS maximum_response_time,count(*) FILTER (WHERE response_time>=1000) AS slow_requests FROM traffic`),
		array("slow_urls", `SELECT url,avg(response_time) AS average_response_time,count(*) AS requests
			FROM traffic GROUP BY url ORDER BY average_response_time DESC NULLS LAST,url LIMIT (SELECT lim FROM options)`),
		array("timeline", `SELECT date_trunc('hour',created_at,'UTC') AS time,avg(response_time) AS average FROM traffic
			WHERE response_time IS NOT NULL GROUP BY 1 ORDER BY 1`),
	},
	"bandwidth": {
		object("summary", `SELECT sum(request_size) AS total_request_bytes,sum(response_size) AS total_response_bytes,
			avg(request_size) AS average_request_size,avg(response_size) AS average_response_size,
			COALESCE(sum(request_size),0)+COALESCE(sum(response_size),0) AS total_bandwidth FROM traffic`),
		array("top_urls", `SELECT url,sum(request_size) AS request_bytes,sum(response_size) AS response_bytes,
			sum(request_size)+sum(response_size) AS total_bandwidth FROM traffic GROUP BY url
			ORDER BY response_bytes DESC,url LIMIT (SELECT lim FROM options)`),
		array("timeline", `SELECT `+hourLabel+` AS time,sum(request_size) AS incoming,sum(response_size) AS outgoing
			FROM traffic GROUP BY 1 ORDER BY 1`),
	},
	"traffic-timeline": {array("results", `SELECT to_char(date_trunc((SELECT bucket FROM options),created_at AT TIME ZONE 'UTC'),
		'YYYY-MM-DD HH24:MI') AS time, `+logCounts+` FROM traffic GROUP BY 1 ORDER BY 1`)},
	"top-attackers": {array("results", `SELECT host(q.ip) AS ip,g.country,q.total_requests,q.total_requests AS attack_requests,
		q.blocked_requests,q.challenge_requests,q.risk_score,q.last_seen,rep.reputation_score,rep.trust_score,
		(t.id IS NOT NULL) AS known_threat,t.category AS threat_category
		FROM (SELECT ip,count(*) AS total_requests,count(*) FILTER (WHERE action IN ('block','blocked')) AS blocked_requests,
			count(*) FILTER (WHERE action='challenge') AS challenge_requests,avg(risk_score) AS risk_score,max(created_at) AS last_seen
			FROM traffic WHERE attack GROUP BY ip ORDER BY total_requests DESC,ip LIMIT (SELECT lim FROM options)) q
		LEFT JOIN LATERAL (SELECT country FROM geoip_geoip WHERE ip_address=q.ip ORDER BY id LIMIT 1) g ON true
		LEFT JOIN ip_reputation_ipreputation rep ON rep.ip_address=q.ip AND rep.domain_id=(SELECT domain FROM options)
		LEFT JOIN threat_intelligence_threatintelligence t ON t.ip_address=q.ip AND t.active ORDER BY q.total_requests DESC,q.ip`)},
	"challenges": {
		object("summary", `SELECT count(*) AS total_challenges,count(*) FILTER (WHERE passed) AS passed,
			count(*) FILTER (WHERE NOT passed) AS failed,
			COALESCE(round(100.0*count(*) FILTER (WHERE passed)/NULLIF(count(*),0),2),0) AS success_rate,
			COALESCE(round(100.0*count(*) FILTER (WHERE NOT passed)/NULLIF(count(*),0),2),0) AS failure_rate
			FROM sessions`),
		array("top_failed_ips", `SELECT host(ip_address) AS ip_address,count(*) AS attempts,count(*) AS failed
			FROM attempts WHERE NOT success GROUP BY ip_address ORDER BY failed DESC,ip_address LIMIT (SELECT lim FROM options)`),
		array("timeline", `SELECT `+hourLabel+` AS time,count(*) AS challenges,count(*) FILTER (WHERE NOT success) AS failed
			FROM attempts GROUP BY 1 ORDER BY 1`),
	},
	"incidents": {
		object("summary", `SELECT count(*) AS total_incidents,count(*) FILTER (WHERE status='OPEN') AS open,
			count(*) FILTER (WHERE status='INVESTIGATING') AS investigating,count(*) FILTER (WHERE status='RESOLVED') AS resolved,
			count(*) FILTER (WHERE severity='CRITICAL') AS critical,count(*) FILTER (WHERE severity='HIGH') AS high,
			count(*) FILTER (WHERE severity='MEDIUM') AS medium,count(*) FILTER (WHERE severity='LOW') AS low FROM incidents`),
		array("severity_distribution", `SELECT severity,count(*) AS count FROM incidents GROUP BY severity ORDER BY count DESC,severity`),
		array("top_source_ips", `SELECT host(source_ip) AS ip_address,count(*) AS incidents FROM incidents GROUP BY source_ip
			ORDER BY incidents DESC,source_ip LIMIT 10`),
		array("timeline", `SELECT `+hourLabel+` AS time,count(*) AS incidents FROM incidents GROUP BY 1 ORDER BY 1`),
	},
	"ip-reputation": {
		object("summary", `SELECT count(*) AS total_ips,COALESCE(sum(total_request),0) AS total_requests,
			COALESCE(sum(attack_count),0) AS total_attacks,COALESCE(sum(challenge_count),0) AS total_challenges,
			COALESCE(sum(blocked_count),0) AS total_blocked,count(*) FILTER (WHERE is_blacklisted) AS blacklisted_ips,
			COALESCE(round(avg(reputation_score),2),0) AS average_reputation_score,
			COALESCE(round(avg(trust_score)::numeric,2),0) AS average_trust_score FROM reputations`),
		array("reputation_distribution", `SELECT t.risk_level,count(r.id) AS count FROM
			(VALUES (1,'critical',0,20),(2,'high',21,40),(3,'medium',41,60),(4,'low',61,80),(5,'clean',81,100))
			AS t(ord,risk_level,low,high) LEFT JOIN reputations r ON r.reputation_score BETWEEN t.low AND t.high
			GROUP BY t.ord,t.risk_level ORDER BY t.ord`),
		array("top_malicious_ips", `SELECT host(ip_address) AS ip_address,reputation_score,trust_score,attack_count,challenge_count,
			blocked_count,total_request,is_blacklisted FROM reputations WHERE attack_count>0 ORDER BY attack_count DESC,reputation_score,id LIMIT 10`),
		array("blacklisted_ips", `SELECT host(ip_address) AS ip_address,reputation_score,trust_score,attack_count,blocked_count,total_request
			FROM reputations WHERE is_blacklisted ORDER BY blocked_count DESC,id LIMIT 10`),
		array("attacking_ips", `SELECT host(ip_address) AS ip_address,attack_count,blocked_count,challenge_count,reputation_score,trust_score
			FROM reputations WHERE attack_count>0 ORDER BY attack_count DESC,id LIMIT 10`),
	},
}

const domainReportScope = `WITH options AS (SELECT $1::bigint AS domain,$2::int AS lim,$3::text AS url,$4::text AS bucket,
	$5::timestamptz AS since,$6::bigint AS owner,$7::bool AS admin,$8::bool AS filter_url),
	domain_access AS (SELECT d.id FROM domains d,options o WHERE d.id=o.domain AND (o.admin OR d.user_id=o.owner)),
	traffic AS (SELECT l.ip, l.country, l.attack, l.action, l.response_time, l.risk_score, l.request_size, l.response_size,
		l.created_at, l.method, l.status_code, l.attack_type, split_part(l.url,'?',1) AS url
		FROM logs l JOIN domain_access d ON d.id=l.domain_id CROSS JOIN options o
		WHERE NOT o.filter_url OR split_part(l.url,'?',1)=o.url),
	sessions AS (SELECT s.* FROM challenge_captcha_challengesession s JOIN domain_access d ON d.id=s.domain_id),
	attempts AS (SELECT a.*,s.ip_address FROM challenge_captcha_challengeattempt a JOIN sessions s ON s.id=a.session_id),
	incidents AS (SELECT i.* FROM incident_incident i JOIN domain_access d ON d.id=i.domain_id),
	reputations AS (SELECT r.* FROM ip_reputation_ipreputation r JOIN domain_access d ON d.id=r.domain_id
		CROSS JOIN options o WHERE r.created_at>=o.since) `

func dashboardRoute(method, path string) (string, int64) {
	if method != http.MethodGet && method != http.MethodHead {
		return "", 0
	}
	base, tail, _ := strings.Cut(strings.TrimPrefix(path, "/api/v1/"), "/")
	if !strings.HasPrefix(path, "/api/v1/") {
		return "", 0
	}
	tail = strings.Trim(tail, "/")
	switch base {
	case "analytics":
		switch tail {
		case "":
			return "dashboard", 0
		case "admin":
			return "admin-analytics", 0
		default:
			if _, ok := domainReports[tail]; ok {
				return tail, 0
			}
		}
	case "audits":
		if tail == "" {
			return base, 0
		}
	case "alerts", "notifications":
		if tail == "" {
			return base, 0
		}
		if id, err := strconv.ParseInt(tail, 10, 64); err == nil && id > 0 && strings.Trim(tail, "0123456789") == "" {
			return base, id
		}
	}
	return "", 0
}

func (a *API) domainAnalytics(w http.ResponseWriter, r *http.Request, u user, route string) {
	values := r.URL.Query()
	id, err := strconv.ParseInt(values.Get("domain"), 10, 64)
	if err != nil || id <= 0 {
		send(w, 400, map[string]any{"success": false, "message": "Domain is required.", "data": nil})
		return
	}
	limit := 20
	if raw := values.Get("limit"); raw != "" {
		limit, err = strconv.Atoi(raw)
		if err != nil || limit < 0 {
			send(w, 400, map[string]any{"detail": "Limit must be a nonnegative integer."})
			return
		}
		limit = min(limit, 1000)
	}
	bucket := values.Get("period")
	if bucket != "minute" && bucket != "day" {
		bucket = "hour"
	}
	url, _, _ := strings.Cut(values.Get("url"), "?")
	var raw []byte
	parts := reportObject(domainReports[route])
	if route == "overview" {
		parts = reportValue(domainReports[route][0])
	}
	sqlText := domainReportScope + `SELECT ` + parts + ` FROM domain_access`
	err = a.db.QueryRowContext(r.Context(), sqlText, id, limit, url, bucket,
		time.Now().Add(-reportPeriod(values.Get("period"))), u.ID, u.admin(), route == "url-details").Scan(&raw)
	if errors.Is(err, sql.ErrNoRows) {
		send(w, 404, map[string]any{"success": false, "message": "Domain not found.", "data": nil})
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	result := json.RawMessage(raw)
	switch route {
	case "ip-reputation":
		send(w, 200, map[string]any{"success": true, "message": "IP reputation analytics retrieved successfully.", "data": result})
	case "url-details":
		var data map[string]any
		if err := json.Unmarshal(raw, &data); err != nil {
			internalError(w, err)
			return
		}
		data["url"] = url
		send(w, 200, data)
	default:
		send(w, 200, result)
	}
}

func reportPeriod(period string) time.Duration {
	switch period {
	case "1h":
		return time.Hour
	case "5h":
		return 5 * time.Hour
	case "7d":
		return 7 * 24 * time.Hour
	case "30d":
		return 30 * 24 * time.Hour
	case "90d":
		return 90 * 24 * time.Hour
	default:
		return 24 * time.Hour
	}
}

func reportObject(parts []reportPart) string {
	var values []string
	for _, part := range parts {
		values = append(values, "'"+part.name+"'", reportValue(part))
	}
	return "jsonb_build_object(" + strings.Join(values, ",") + ")"
}

func reportValue(part reportPart) string {
	if part.shape == reportScalar {
		return "(" + part.query + ")"
	}
	if part.shape == reportSingle {
		return "(SELECT to_jsonb(result) FROM (" + part.query + ") AS result)"
	}
	return "(SELECT COALESCE(jsonb_agg(to_jsonb(result)),'[]'::jsonb) FROM (" + part.query + ") AS result)"
}

func (a *API) queryDashboard(ctx context.Context, scope string, parts []reportPart, args ...any) (json.RawMessage, error) {
	var raw []byte
	err := a.db.QueryRowContext(ctx, scope+" SELECT "+reportObject(parts), args...).Scan(&raw)
	return json.RawMessage(raw), err
}
