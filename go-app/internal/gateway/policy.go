package gateway

import (
	"context"
	"encoding/json"
	"errors"
	"spiderwall/app/internal/rules"
)

type policy struct {
	sql, xss, ai, rate                 bool
	requests                           int64
	challenge, block                   int
	csrf, uploads, bots, geo           bool
	underAttack                        bool
	methods, countryAllow, countryDeny []string
	customRules                        []rules.DomainRule
	maxBody                            int64
	maxURL                             int
}

var defaultPolicy = policy{sql: true, xss: true, ai: true, rate: true, challenge: 50, block: 75, maxBody: 1 << 20, maxURL: 8192}

func (a *app) protectedDomain(ctx context.Context, host string) (domain, policy, error) {
	var d domain
	var p policy
	var methods, countryAllow, countryDeny, customRules []byte
	err := a.db.QueryRowContext(ctx, `SELECT d.id,d.origin,
		COALESCE(p.sql_protection,true),COALESCE(p.xss_protection,true),COALESCE(p.ai_protection,true),
		COALESCE(p.rate_limit_enabled,true),COALESCE(p.request_per_minute,0),
		COALESCE(p.challange_threshold,50),COALESCE(p.block_threshold,75),
		COALESCE(p.csrf_protection,false),COALESCE(p.file_upload_protection,false),
		COALESCE(p.bad_bot_protection,false),COALESCE(p.geo_blocking,false),
		COALESCE(p.allowed_methods,'[]'::jsonb),COALESCE(p.country_whitelist,'[]'::jsonb),COALESCE(p.country_blacklist,'[]'::jsonb),
		COALESCE(p.max_body_size,1048576),COALESCE(p.max_url_length,8192),
		COALESCE((to_jsonb(p)->>'under_attack_mode')::boolean,false),
		COALESCE(to_jsonb(d)->'custom_security_rules','[]'::jsonb)
		FROM domains d LEFT JOIN domain_policy_domainpolicy p ON p.domain_id=d.id
		WHERE lower(d.name)=$1 AND d.is_active ORDER BY d.id LIMIT 1`, host).
		Scan(&d.ID, &d.Origin, &p.sql, &p.xss, &p.ai, &p.rate, &p.requests, &p.challenge, &p.block,
			&p.csrf, &p.uploads, &p.bots, &p.geo, &methods, &countryAllow, &countryDeny, &p.maxBody, &p.maxURL, &p.underAttack, &customRules)
	if err == nil && (p.challenge < 0 || p.block <= p.challenge || p.requests < 0 ||
		p.maxBody < 0 || p.maxBody > 16<<20 || p.maxURL <= 0 ||
		json.Unmarshal(customRules, &p.customRules) != nil ||
		json.Unmarshal(methods, &p.methods) != nil || json.Unmarshal(countryAllow, &p.countryAllow) != nil ||
		json.Unmarshal(countryDeny, &p.countryDeny) != nil) {
		err = errors.New("invalid domain firewall policy")
	}
	return d, p, err
}
