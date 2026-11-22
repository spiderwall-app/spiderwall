package api

import (
	"database/sql"
	"encoding/json"
	"errors"
	"math"
	"net/http"

	"spiderwall/app/internal/records"
)

func (a *API) reputationAction(w http.ResponseWriter, r *http.Request, u user, action string) {
	ctx := r.Context()
	input, err := readConfig(w, r)
	if err != nil {
		configError(w, 400, "Invalid JSON request.")
		return
	}
	ip, ok := validIP(input["ip"])
	domain, validDomain := integerField(input["domain"], 1, math.MaxInt64)
	if !ok || !validDomain {
		configError(w, 400, "A valid IP address and domain are required.")
		return
	}
	var event string
	switch action {
	case "record":
		event = "allow"
		if value, ok := input["action"]; ok {
			event, _ = value.(string)
		}
	case "event":
		event, _ = input["event"].(string)
	}
	if (action == "record" || action == "event") && event != "allow" && event != "attack" && event != "challenge" && event != "blocked" {
		configError(w, 400, "Invalid reputation event.")
		return
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if configDBError(w, err, "IP reputation") {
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
	if event != "" {
		err = records.SaveReputation(ctx, tx, domain, ip, event)
	} else {
		_, err = tx.ExecContext(ctx, `INSERT INTO ip_reputation_ipreputation
			(ip_address,domain_id,attack_count,blocked_count,challenge_count,total_request,reputation_score,trust_score,
			is_blacklisted,first_seen,last_seen,created_at,updated_at)
			VALUES($1,$2,0,0,0,0,50,50,false,now(),now(),now(),now())
			ON CONFLICT(ip_address,domain_id) DO NOTHING`, ip, domain)
	}
	if configDBError(w, err, "IP reputation") {
		return
	}
	raw, err := txJSON(ctx, tx, "SELECT "+reputationColumns+` FROM ip_reputation_ipreputation x
		LEFT JOIN domains d ON d.id=x.domain_id WHERE x.domain_id=$1 AND x.ip_address=$2`, domain, ip)
	if configDBError(w, err, "IP reputation") || configDBError(w, tx.Commit(), "IP reputation") {
		return
	}
	if action == "lookup" {
		configData(w, 200, raw, "IP reputation retrieved successfully.")
		return
	}
	row, err := decodeStored(raw)
	if configDBError(w, err, "IP reputation") {
		return
	}
	if action == "security" {
		score, _ := integerField(row["reputation_score"], 0, 100)
		total, _ := integerField(row["total_request"], 0, math.MaxInt64)
		attack, _ := integerField(row["attack_count"], 0, math.MaxInt64)
		challenge, _ := integerField(row["challenge_count"], 0, math.MaxInt64)
		blocked, _ := integerField(row["blocked_count"], 0, math.MaxInt64)
		ratio := func(count int64) float64 {
			if total == 0 {
				return 0
			}
			return math.Round(10000*float64(count)/float64(total)) / 100
		}
		decision := "allow"
		switch {
		case row["is_blacklisted"] == true || score <= 20:
			decision = "blocked"
		case score <= 40:
			decision = "challenge"
		case score <= 60:
			decision = "monitor"
		}
		configData(w, 200, map[string]any{"ip": ip, "domain": domain, "reputation_score": score, "trust_score": row["trust_score"],
			"is_blacklisted": row["is_blacklisted"], "decision": decision, "statistics": map[string]any{
				"total_requests": total, "attack_count": attack, "challenge_count": challenge, "blocked_count": blocked,
				"attack_ratio": ratio(attack), "challenge_ratio": ratio(challenge), "blocked_ratio": ratio(blocked),
			}}, "")
		return
	}
	row["ip"], row["domain"] = ip, domain
	message := "IP reputation updated successfully."
	if action == "event" {
		message = "IP reputation event recorded successfully."
	}
	configData(w, 200, row, message)
}

func (a *API) threatAction(w http.ResponseWriter, r *http.Request, u user, action string) {
	ctx := r.Context()
	if action != "check" && !u.admin() {
		configError(w, 403, "Only administrators can create threat intelligence.")
		return
	}
	input, err := readConfig(w, r)
	if err != nil {
		configError(w, 400, "Invalid JSON request.")
		return
	}
	ip, ok := validIP(input["ip_address"])
	if !ok && action == "record" {
		ip, ok = validIP(input["ip"])
	}
	if !ok {
		configError(w, 400, "A valid IP address is required.")
		return
	}
	projection := "SELECT " + threatColumns + " FROM threat_intelligence_threatintelligence x"
	if action == "check" {
		raw, err := configRows(ctx, a.db, projection+" WHERE x.ip_address=$1 AND x.active", false, ip)
		if errors.Is(err, sql.ErrNoRows) {
			configData(w, 200, map[string]any{"found": false, "ip_address": ip, "risk_score": 0, "category": nil, "source": nil, "active": false, "action": "allow"}, "No active threat found.")
			return
		}
		if configDBError(w, err, "Threat intelligence") {
			return
		}
		result, err := decodeStored(raw)
		if configDBError(w, err, "Threat intelligence") {
			return
		}
		risk, _ := integerField(result["risk_score"], 0, math.MaxInt32)
		decision := "allow"
		if risk >= 80 {
			decision = "block"
		} else if risk >= 50 {
			decision = "challenge"
		}
		result["found"], result["action"] = true, decision
		configData(w, 200, result, "Threat intelligence found.")
		return
	}
	category, ok := textField(input["category"], 150, false)
	source, sourceOK := textField(input["source"], 150, false)
	if action == "record" {
		source, sourceOK = "Internal", true
	}
	risk := int64(50)
	if action == "record" {
		risk = 80
	}
	riskOK := true
	if value, found := input["risk_score"]; found {
		risk, riskOK = integerField(value, 0, 100)
	}
	if !ok || !sourceOK || !riskOK {
		configError(w, 400, "A valid category, source, and risk score from 0 to 100 are required.")
		return
	}
	var description any
	if value := input["description"]; value != nil {
		s, ok := textField(value, 0, true)
		if !ok {
			configError(w, 400, "Invalid threat description.")
			return
		}
		description = s
	}
	active := true
	if value, found := input["active"]; found && action == "create" {
		active, ok = value.(bool)
		if !ok {
			configError(w, 400, "Active must be a boolean.")
			return
		}
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if configDBError(w, err, "Threat intelligence") {
		return
	}
	defer tx.Rollback()
	var id int64
	query := `INSERT INTO threat_intelligence_threatintelligence(ip_address,source,category,risk_score,description,active,first_seen,last_updated)
		VALUES($1,$2,$3,$4,$5,$6,now(),now())`
	message, status := "Threat intelligence created successfully.", 201
	if action == "record" {
		message, status = "Threat intelligence recorded successfully.", 200
		query += ` ON CONFLICT(ip_address) DO UPDATE SET source=EXCLUDED.source,category=EXCLUDED.category,
			risk_score=GREATEST(threat_intelligence_threatintelligence.risk_score,EXCLUDED.risk_score),
			description=COALESCE(NULLIF(EXCLUDED.description,''),threat_intelligence_threatintelligence.description),
			active=true,last_updated=now()`
	}
	err = tx.QueryRowContext(ctx, query+" RETURNING id", ip, source, category, risk, description, active).Scan(&id)
	if duplicateKey(err) {
		invalidDomain(w, 0, map[string][]string{"ip_address": {"A record with this IP address already exists."}})
		return
	}
	if configDBError(w, err, "Threat intelligence") {
		return
	}
	raw, err := txJSON(ctx, tx, projection+" WHERE x.id=$1", id)
	if configDBError(w, err, "Threat intelligence") || configDBError(w, a.configAudit(r, tx, u, id, "ThreatIntelligence", action, message, json.RawMessage(raw)), "Threat intelligence") ||
		configDBError(w, tx.Commit(), "Threat intelligence") {
		return
	}
	configData(w, status, raw, message)
}
