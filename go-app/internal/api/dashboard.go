package api

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"time"
)

const viewerScope = `WITH owned AS (SELECT * FROM domains WHERE user_id=$1),
	traffic AS (SELECT l.* FROM logs l JOIN owned d ON d.id=l.domain_id),
	incidents AS (SELECT i.* FROM incident_incident i JOIN owned d ON d.id=i.domain_id),
	incident_counts AS (SELECT count(*) AS total,count(*) FILTER (WHERE severity='CRITICAL') AS critical,
		count(*) FILTER (WHERE severity='HIGH') AS high,
		count(*) FILTER (WHERE status IN ('OPEN','INVESTIGATING')) AS open FROM incidents),
	health AS (SELECT *,GREATEST(0,100-critical*15-high*7-open*3) AS score FROM incident_counts)`

var viewerParts = []reportPart{
	object("overview", `SELECT (SELECT count(*) FROM owned) AS domains,count(*) AS total_requests,
		count(*) FILTER (WHERE action IN ('block','blocked')) AS blocked_requests,
		count(*) FILTER (WHERE attack) AS attack_requests,
		count(*) FILTER (WHERE action='challenge') AS challenge_requests,
		(SELECT total FROM incident_counts) AS incidents FROM traffic`),
	scalar("security_health", `SELECT CASE WHEN EXISTS(SELECT 1 FROM owned) THEN jsonb_build_object(
		'score',score,'level',CASE WHEN score>=80 THEN 'GOOD' WHEN score>=60 THEN 'MEDIUM' WHEN score>=40 THEN 'WARNING' ELSE 'CRITICAL' END,
		'status',CASE WHEN score>=60 THEN 'protected' ELSE 'attention_required' END,
		'incidents',jsonb_build_object('total',total,'open',open,'critical',critical,'high',high))
		ELSE '{"score":0,"level":"NO_DOMAINS","status":"inactive"}'::jsonb END FROM health`),
	array("domains", `SELECT d.id,d.name,CASE WHEN COALESCE(i.open,0)>0 THEN 'attention' ELSE 'protected' END AS status,
		COALESCE(l.requests,0) AS requests,COALESCE(i.open,0) AS open_incidents,d.created_at
		FROM owned d LEFT JOIN (SELECT domain_id,count(*) AS requests FROM traffic GROUP BY domain_id) l ON l.domain_id=d.id
		LEFT JOIN (SELECT domain_id,count(*) AS open FROM incidents WHERE status IN ('OPEN','INVESTIGATING')
		GROUP BY domain_id) i ON i.domain_id=d.id ORDER BY d.created_at DESC,d.id DESC`),
	object("alerts", `SELECT (SELECT total FROM incident_counts) AS total,`+
		reportValue(array("", `SELECT i.id,d.name AS domain,i.severity,i.status,host(i.source_ip) AS source_ip,i.created_at
			FROM incidents i JOIN owned d ON d.id=i.domain_id ORDER BY i.created_at DESC,i.id DESC LIMIT 10`))+` AS items`),
	array("activity", `SELECT l.id,d.name AS domain,host(l.ip) AS ip,CASE WHEN l.attack THEN 'attack' ELSE l.action END AS type,l.action,l.created_at
		FROM traffic l JOIN owned d ON d.id=l.domain_id ORDER BY l.created_at DESC,l.id DESC LIMIT 10`),
	array("traffic", `SELECT (created_at AT TIME ZONE 'UTC')::date AS date,count(*) AS total,
		count(*) FILTER (WHERE attack) AS attacks,count(*) FILTER (WHERE action IN ('block','blocked')) AS blocked,
		count(*) FILTER (WHERE action='challenge') AS challenges FROM traffic
		WHERE created_at>=now()-interval '7 days' GROUP BY 1 ORDER BY 1`),
	object("quick_actions", `SELECT (SELECT count(*) FROM owned) AS domains,(SELECT total FROM incident_counts) AS incidents`),
}

const globalScope = `WITH params AS (SELECT $1::timestamptz AS since,$2::text AS bucket),
	traffic AS (SELECT l.* FROM logs l,params p WHERE l.created_at>=p.since),
	incidents AS (SELECT i.* FROM incident_incident i,params p WHERE i.created_at>=p.since)`

var globalParts = []reportPart{
	object("overview", `SELECT count(*) AS total_requests,count(*) FILTER (WHERE lower(action)='allow') AS clean_requests,
		count(*) FILTER (WHERE attack) AS attack_requests,count(*) FILTER (WHERE action IN ('block','blocked')) AS blocked_requests,
		count(*) FILTER (WHERE action='challenge') AS challenge_requests,
		COALESCE(round(100.0*count(*) FILTER (WHERE attack)/NULLIF(count(*),0),2),0) AS threat_rate,
		COALESCE(sum(response_size),0) AS bandwidth,COALESCE(round(avg(response_time)::numeric,2),0) AS average_response_time FROM traffic`),
	array("traffic", `SELECT date_trunc((SELECT bucket FROM params),created_at,'UTC') AS time,count(*) AS total,
		count(*) FILTER (WHERE lower(action)='allow') AS clean,count(*) FILTER (WHERE attack) AS attacks,
		count(*) FILTER (WHERE action IN ('block','blocked')) AS blocked,
		count(*) FILTER (WHERE action='challenge') AS challenge FROM traffic GROUP BY 1 ORDER BY 1`),
	array("attack_types", `SELECT attack_type,count(*) AS count FROM traffic WHERE attack GROUP BY attack_type ORDER BY count DESC,attack_type`),
	array("top_attackers", `SELECT host(ip) AS ip,host(ip) AS source_ip,count(*) AS attacks,count(*) FILTER (WHERE action IN ('block','blocked')) AS blocked
		FROM traffic WHERE attack GROUP BY ip ORDER BY attacks DESC,ip LIMIT 10`),
	array("top_domains", `SELECT l.domain_id,d.name AS domain__name,count(*) AS requests,
		count(*) FILTER (WHERE l.attack) AS attacks,count(*) FILTER (WHERE l.action IN ('block','blocked')) AS blocked
		FROM traffic l JOIN domains d ON d.id=l.domain_id GROUP BY l.domain_id,d.name ORDER BY requests DESC,l.domain_id LIMIT 10`),
	array("countries", `SELECT country,count(*) AS total,count(*) FILTER (WHERE lower(action)='allow') AS clean,
		count(*) FILTER (WHERE attack) AS attacks,count(*) FILTER (WHERE action IN ('block','blocked')) AS blocked
		FROM traffic GROUP BY country ORDER BY total DESC,country`),
	array("status_codes", `SELECT status_code,count(*) AS count FROM traffic GROUP BY status_code ORDER BY count DESC,status_code`),
	array("request_methods", `SELECT method,count(*) AS count FROM traffic GROUP BY method ORDER BY count DESC,method`),
	object("response_time", `SELECT avg(response_time) AS average,min(response_time) AS minimum,max(response_time) AS maximum FROM traffic`),
	object("bandwidth", `SELECT COALESCE(sum(response_size),0) AS total FROM traffic`),
	object("incidents", `SELECT count(*) AS total,count(*) FILTER (WHERE status='OPEN') AS open,
		count(*) FILTER (WHERE severity='CRITICAL') AS critical,count(*) FILTER (WHERE severity='HIGH') AS high,
		count(*) FILTER (WHERE severity='MEDIUM') AS medium,count(*) FILTER (WHERE severity='LOW') AS low FROM incidents`),
}

func scalar(name, query string) reportPart { return reportPart{name, query, reportScalar} }

func (a *API) dashboard(w http.ResponseWriter, r *http.Request, u user) {
	data, err := a.queryDashboard(r.Context(), viewerScope, viewerParts, u.ID)
	if err != nil {
		internalError(w, err)
		return
	}
	send(w, 200, map[string]any{"success": true, "message": "Dashboard retrieved successfully.", "data": data})
}

func (a *API) adminAnalytics(w http.ResponseWriter, r *http.Request, u user) {
	if !u.admin() {
		send(w, 403, map[string]any{"success": false, "message": "Only administrators can access global analytics."})
		return
	}
	period := reportPeriod(r.URL.Query().Get("period"))
	bucket := "hour"
	if period > 24*time.Hour {
		bucket = "day"
	}
	data, err := a.queryDashboard(r.Context(), globalScope, globalParts, time.Now().Add(-period), bucket)
	if err != nil {
		internalError(w, err)
		return
	}
	send(w, 200, map[string]any{"success": true, "message": "Spiderwall analytics retrieved successfully.", "data": data})
}

func (a *API) dashboardRecord(w http.ResponseWriter, r *http.Request, u user, route string, id int64) {
	ctx := r.Context()
	var query string
	var args []any
	switch route {
	case "alerts":
		query = `SELECT x.id,x.title,x.serverity,x.status,x.description,host(x.source_ip) AS source_ip,
			x.attack_type,x.risk_score,x.created_at,x.updated_at,x.domain_id AS domain
			FROM alert_alert x LEFT JOIN domains d ON d.id=x.domain_id
			WHERE ($1 OR d.user_id=$2) AND ($3=0 OR x.id=$3) ORDER BY x.created_at DESC,x.id DESC`
		args = []any{u.admin(), u.ID, id}
	case "notifications":
		query = `SELECT id,title,notification_type,message,is_read,created_at,updated_at,recipient_id AS recipient
			FROM notification_notification WHERE recipient_id=$1 AND ($2=0 OR id=$2) ORDER BY created_at DESC,id DESC`
		args = []any{u.ID, id}
	case "audits":
		query = `SELECT a.id,host(a.ip_address) AS ip_address,COALESCE(d.name,'None') AS domain,
			a.object_type,a.object_id,a.message,a.action,a.details,a.created_by_id AS created_by,
			a.updated_by_id AS updated_by,a.created_at,a.updated_at FROM audit_audit a
			LEFT JOIN domains d ON d.id=a.domain_id WHERE ($1 OR a.created_by_id=$2) ORDER BY a.id`
		args = []any{u.admin(), u.ID}
	}
	if id == 0 {
		page, requested, valid := readPage(r)
		if !valid {
			configError(w, 400, "Invalid page or page size.")
			return
		}
		if requested {
			base, _, _ := strings.Cut(query, " ORDER BY ")
			q := recordQuery{from: "(" + base + ") x", args: args}
			columns := "x.*"
			values := r.URL.Query()
			search := strings.TrimSpace(values.Get("search"))
			switch route {
			case "alerts":
				columns += ",x.serverity AS severity"
				if search != "" {
					q.filter("strpos(lower(x.title||' '||coalesce(x.source_ip,'')),lower($%d))>0", search)
				}
				if v := values.Get("severity"); v != "" && v != "all" {
					q.filter("x.serverity=$%d", v)
				}
				if v := values.Get("status"); v != "" && v != "all" {
					q.filter("x.status=$%d", v)
				}
			case "notifications":
				if search != "" {
					q.filter("strpos(lower(x.title||' '||coalesce(x.message,'')),lower($%d))>0", search)
				}
				if v := values.Get("type"); v != "" && v != "all" {
					q.filter("x.notification_type=$%d", v)
				}
				if v := values.Get("read"); v == "true" || v == "false" {
					q.filter("x.is_read=$%d", v == "true")
				}
			case "audits":
				if search != "" {
					q.filter("strpos(lower(x.message||' '||x.domain||' '||coalesce(x.ip_address,'')),lower($%d))>0", search)
				}
				if v := values.Get("action"); v != "" && v != "all" {
					q.filter("lower(x.action)=lower($%d)", v)
				}
			}
			a.recordPage(w, r, q, columns, route, page)
			return
		}
	}
	var raw []byte
	sqlText := "SELECT " + reportValue(array("", query))
	if id != 0 {
		sqlText = "SELECT to_jsonb(result) FROM (" + query + ") AS result"
	}
	err := a.db.QueryRowContext(ctx, sqlText, args...).Scan(&raw)
	if errors.Is(err, sql.ErrNoRows) {
		send(w, 404, map[string]string{"detail": "Record not found."})
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	send(w, 200, map[string]any{"success": true, "data": json.RawMessage(raw)})
}
