package api

import (
	"database/sql"
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"strings"
)

const policyColumns = "id,domain_id AS domain,sql_protection,xss_protection,ai_protection,rate_limit_enabled,request_per_minute,challange_threshold,block_threshold,updated_at,csrf_protection,file_upload_protection,bad_bot_protection,geo_blocking,allowed_methods,country_whitelist,country_blacklist,max_body_size,max_url_length,COALESCE((to_jsonb(domain_policy_domainpolicy)->>'under_attack_mode')::boolean,false) AS under_attack_mode"

func (a *API) domainPolicy(w http.ResponseWriter, r *http.Request, u user, domain int64) {
	ctx := r.Context()
	var input map[string]any
	var err error
	if r.Method == "PUT" || r.Method == "PATCH" {
		input, err = readConfig(w, r)
		if err != nil {
			configError(w, 400, "Invalid JSON request.")
			return
		}
	}
	underAttack, hasUnderAttack := input["under_attack_mode"]
	if hasUnderAttack {
		if _, ok := underAttack.(bool); !ok {
			invalidDomain(w, 0, map[string][]string{"under_attack_mode": {"Enter a valid boolean."}})
			return
		}
		ok, err := configExists(r, a.db, u, domain)
		if configDBError(w, err, "Policy") {
			return
		}
		if !ok {
			configError(w, 404, "Domain not found.")
			return
		}
		var columnExists bool
		err = a.db.QueryRowContext(ctx, `SELECT EXISTS (SELECT 1 FROM pg_attribute
			WHERE attrelid='domain_policy_domainpolicy'::regclass
			AND attname='under_attack_mode' AND NOT attisdropped)`).Scan(&columnExists)
		if configDBError(w, err, "Policy") {
			return
		}
		if !columnExists {
			_, err = a.db.ExecContext(ctx, `ALTER TABLE domain_policy_domainpolicy
				ADD COLUMN IF NOT EXISTS under_attack_mode boolean NOT NULL DEFAULT false`)
			if configDBError(w, err, "Policy") {
				return
			}
		}
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if configDBError(w, err, "Policy") {
		return
	}
	defer tx.Rollback()
	ok, err := configExists(r, tx, u, domain)
	if configDBError(w, err, "Policy") {
		return
	}
	if !ok {
		configError(w, 404, "Domain not found.")
		return
	}
	if _, err := tx.ExecContext(ctx, `INSERT INTO domain_policy_domainpolicy
		(domain_id,sql_protection,xss_protection,ai_protection,rate_limit_enabled,request_per_minute,
		challange_threshold,block_threshold,updated_at,allowed_methods,bad_bot_protection,country_blacklist,
		country_whitelist,csrf_protection,file_upload_protection,geo_blocking,max_body_size,max_url_length)
		VALUES ($1,true,true,true,true,100,50,75,current_date,'["GET","POST","PUT","DELETE"]',true,'[]','[]',true,true,false,10485760,2048)
		ON CONFLICT (domain_id) DO NOTHING`, domain); configDBError(w, err, "Policy") {
		return
	}
	var raw []byte
	query := "SELECT to_jsonb(item) FROM (SELECT " + policyColumns + " FROM domain_policy_domainpolicy WHERE domain_id=$1 FOR UPDATE) item"
	if err := tx.QueryRowContext(ctx, query, domain).Scan(&raw); configDBError(w, err, "Policy") {
		return
	}
	message := ""
	if input != nil {
		fields, err := decodeStored(raw)
		if configDBError(w, err, "Policy") {
			return
		}
		booleans := []string{"sql_protection", "xss_protection", "ai_protection", "rate_limit_enabled",
			"csrf_protection", "file_upload_protection", "bad_bot_protection", "geo_blocking"}
		copyFields(fields, input, booleans...)
		copyFields(fields, input, "request_per_minute", "challange_threshold", "block_threshold",
			"allowed_methods", "country_whitelist", "country_blacklist", "max_body_size", "max_url_length")
		validation := make(map[string][]string)
		for _, field := range booleans {
			if _, ok := fields[field].(bool); !ok {
				validation[field] = []string{"Enter a valid boolean."}
			}
		}
		rpm, ok := integerField(fields["request_per_minute"], 1, math.MaxInt32)
		if !ok {
			validation["request_per_minute"] = []string{"Request per minute must be greater than zero."}
		}
		challenge, cOK := integerField(fields["challange_threshold"], 0, math.MaxInt32)
		block, bOK := integerField(fields["block_threshold"], 0, math.MaxInt32)
		if !cOK || !bOK || challenge >= block {
			validation["non_field_errors"] = []string{"Challenge threshold must be lower than block threshold."}
		}
		maxBody, bodyOK := integerField(fields["max_body_size"], 0, 16<<20)
		maxURL, urlOK := integerField(fields["max_url_length"], 1, 65536)
		if !bodyOK {
			validation["max_body_size"] = []string{"Enter a body limit from 0 to 16 MiB in bytes."}
		}
		if !urlOK {
			validation["max_url_length"] = []string{"Enter a URL limit from 1 to 65536 bytes."}
		}
		methods, methodsOK := policyList(fields["allowed_methods"], 32)
		if !methodsOK {
			validation["allowed_methods"] = []string{"Enter a list of HTTP methods."}
		}
		whitelist, whiteOK := policyList(fields["country_whitelist"], 150)
		if !whiteOK {
			validation["country_whitelist"] = []string{"Enter a list of country names or codes."}
		}
		blacklist, blackOK := policyList(fields["country_blacklist"], 150)
		if !blackOK {
			validation["country_blacklist"] = []string{"Enter a list of country names or codes."}
		}
		for _, method := range methods {
			if strings.Trim(method, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&'*+-.^_`|~") != "" || method == "CONNECT" || method == "TRACE" {
				validation["allowed_methods"] = []string{"Enter valid methods other than CONNECT and TRACE."}
				break
			}
		}
		if len(validation) > 0 {
			invalidDomain(w, 0, validation)
			return
		}
		methodJSON, _ := json.Marshal(methods)
		whiteJSON, _ := json.Marshal(whitelist)
		blackJSON, _ := json.Marshal(blacklist)
		if _, err := tx.ExecContext(ctx, `UPDATE domain_policy_domainpolicy SET sql_protection=$2,xss_protection=$3,ai_protection=$4,
			rate_limit_enabled=$5,request_per_minute=$6,challange_threshold=$7,block_threshold=$8,
			csrf_protection=$9,file_upload_protection=$10,bad_bot_protection=$11,geo_blocking=$12,
			allowed_methods=$13,country_whitelist=$14,country_blacklist=$15,max_body_size=$16,max_url_length=$17,
			updated_at=current_date WHERE domain_id=$1`, domain, fields["sql_protection"], fields["xss_protection"],
			fields["ai_protection"], fields["rate_limit_enabled"], rpm, challenge, block, fields["csrf_protection"],
			fields["file_upload_protection"], fields["bad_bot_protection"], fields["geo_blocking"], string(methodJSON),
			string(whiteJSON), string(blackJSON), maxBody, maxURL); configDBError(w, err, "Policy") {
			return
		}
		if hasUnderAttack {
			_, err := tx.ExecContext(ctx, `UPDATE domain_policy_domainpolicy SET under_attack_mode=$2 WHERE domain_id=$1`, domain, underAttack)
			if configDBError(w, err, "Policy") {
				return
			}
		}
		var id int64
		if err := tx.QueryRowContext(ctx, "SELECT id,("+query+") FROM domain_policy_domainpolicy WHERE domain_id=$1", domain).Scan(&id, &raw); configDBError(w, err, "Policy") {
			return
		}
		message = "Policy updated successfully."
		if configDBError(w, a.configAudit(r, tx, u, id, "DomainPolicy", "update", message, json.RawMessage(raw)), "Policy") {
			return
		}
	}
	if configDBError(w, tx.Commit(), "Policy") {
		return
	}
	configData(w, 200, json.RawMessage(raw), message)
}

func policyList(raw any, limit int) ([]string, bool) {
	items, ok := raw.([]any)
	if !ok || len(items) > 300 {
		return nil, false
	}
	values := make([]string, 0, len(items))
	seen := make(map[string]bool)
	for _, item := range items {
		value, ok := textField(item, limit, false)
		if !ok {
			return nil, false
		}
		value = strings.ToUpper(value)
		if !seen[value] {
			values = append(values, value)
			seen[value] = true
		}
	}
	return values, true
}

func (a *API) checkIPConfig(w http.ResponseWriter, r *http.Request, u user) {
	input, err := readConfig(w, r)
	if err != nil {
		configError(w, 400, "Invalid JSON request.")
		return
	}
	domain, ok := integerField(input["domain_id"], 1, math.MaxInt64)
	ip, valid := validIP(input["ip_address"])
	if !valid {
		ip, valid = validIP(input["ip"])
	}
	if !ok || !valid {
		configError(w, 400, "A valid domain and IP address are required.")
		return
	}
	allowed, err := configExists(r, a.db, u, domain)
	if configDBError(w, err, "Domain") {
		return
	}
	if !allowed {
		configError(w, 404, "Domain not found.")
		return
	}
	raw, err := configRows(r.Context(), a.db, "SELECT "+configResources["ip"].columns+" FROM ips_ipaddress x WHERE x.domain_id=$1 AND x.ip_address=$2", false, domain, ip)
	if errors.Is(err, sql.ErrNoRows) {
		configData(w, 200, map[string]any{"ip": ip, "exists": false, "blocked": false, "action": nil}, "IP address is not registered for this domain.")
		return
	}
	if configDBError(w, err, "IP address") {
		return
	}
	result, err := decodeStored(raw)
	if configDBError(w, err, "IP address") {
		return
	}
	result["ip"], result["exists"] = json.RawMessage(raw), true
	configData(w, 200, result, "IP address found.")
}

func (a *API) geoConfiguration(w http.ResponseWriter, r *http.Request, route securityRoute) {
	address := route.ip
	if route.action == "lookup" {
		input, err := readConfig(w, r)
		if err != nil {
			configError(w, 400, "Invalid JSON request.")
			return
		}
		value, ok := validIP(input["ip"])
		if !ok {
			configError(w, 400, "Enter a valid IP address.")
			return
		}
		address = value
	}
	query := `SELECT id,host(ip_address) AS ip_address,country,city,asn,isp,created_at,updated_at
		FROM geoip_geoip`
	args := []any{}
	if address != "" {
		value, ok := validIP(address)
		if !ok {
			configError(w, 404, "IP information not found.")
			return
		}
		query += " WHERE ip_address=$1"
		args = append(args, value)
	}
	if address == "" && a.resourcePage(w, r, "geo", query, args...) {
		return
	}
	raw, err := configRows(r.Context(), a.db, query+" ORDER BY updated_at DESC,id DESC"+map[bool]string{true: " LIMIT 1"}[address != ""], address == "", args...)
	if configDBError(w, err, "IP information") {
		return
	}
	if route.action == "lookup" {
		row, err := decodeStored(raw)
		if configDBError(w, err, "IP information") {
			return
		}
		send(w, 200, map[string]any{"ip": row["ip_address"], "country": row["country"], "city": row["city"], "asn": row["asn"], "isp": row["isp"]})
		return
	}
	configData(w, 200, raw, "")
}
