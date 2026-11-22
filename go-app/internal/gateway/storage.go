package gateway

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/netip"
	"path"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"

	"spiderwall/app/internal/predictor"
	"spiderwall/app/internal/records"
)

func (a *app) ipBlockReason(ctx context.Context, id int64, ip string) (string, error) {
	var allowed, blocked bool
	err := a.db.QueryRowContext(ctx, `SELECT
		COALESCE(bool_or(action='ALLOW'),false),
		COALESCE(bool_or(blocked AND action='DENY'),false)
		FROM ips_ipaddress WHERE domain_id=$1 AND ip_address=$2`, id, ip).Scan(&allowed, &blocked)
	if err != nil {
		return "", err
	}
	if blocked {
		return "BLACKLIST", nil
	}
	if allowed {
		return "", nil
	}
	if a.ipFeeds.contains(ip) {
		return "IP_REPUTATION_FEED", nil
	}
	n, err := a.redis.Exists(ctx, autoBlockKey(id, ip)).Result()
	if n > 0 {
		return "BLACKLIST", err
	}
	return "", err
}

type rateLimit struct{ id, requests, seconds int64 }

var incrementRate = redis.NewScript(`
local count = redis.call('INCR', KEYS[1])
if redis.call('TTL', KEYS[1]) == -1 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return count
`)

var reserveViolation = redis.NewScript(`
local ttl = redis.call('PTTL', KEYS[1])
if ttl <= 0 then return 0 end
if not redis.call('SET', KEYS[2], ARGV[1], 'PX', ttl, 'NX') then return 0 end
return 1
`)

var releaseViolation = redis.NewScript(`
if redis.call('GET', KEYS[1]) == ARGV[1] then
  redis.call('DEL', KEYS[1])
end
return 0
`)

func (a *app) recordViolation(ctx context.Context, key string, domainID int64, ip, path string, count int64) error {
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 2*time.Second)
	defer cancel()
	var token [16]byte
	if _, err := rand.Read(token[:]); err != nil {
		return err
	}
	reservation := hex.EncodeToString(token[:])
	lock := "ratelimit:recorded:" + key
	ok, err := reserveViolation.Run(ctx, a.redis, []string{"ratelimit:" + key, lock}, reservation).Int()
	if err != nil || ok != 1 {
		return err
	}
	_, err = a.db.ExecContext(ctx, `INSERT INTO rate_limit_ratelimitviolation(domain_id,ip_address,route,request_count,created_at)
		VALUES($1,$2,left($3,255),$4,now())`, domainID, ip, path, min(count, 2147483647))
	if err != nil {
		cleanup, cancel := context.WithTimeout(context.WithoutCancel(ctx), time.Second)
		defer cancel()
		return errors.Join(err, releaseViolation.Run(cleanup, a.redis, []string{lock}, reservation).Err())
	}
	return nil
}

func (a *app) rateLimit(ctx context.Context, domainID int64, ip, path string, defaultRequests int64) (*rateLimit, int64, error) {
	rows, err := a.db.QueryContext(ctx, `SELECT id,route,request,second FROM rate_limit_ratelimit
		WHERE domain_id=$1 AND enabled ORDER BY (route=$2) DESC, (route IN ('','*')), length(route) DESC, id`, domainID, canonicalRatePath(path))
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()
	for rows.Next() {
		var limit rateLimit
		var route string
		if err := rows.Scan(&limit.id, &route, &limit.requests, &limit.seconds); err != nil {
			return nil, 0, err
		}
		if !routeMatches(route, path) {
			continue
		}
		if limit.seconds <= 0 || limit.requests <= 0 {
			return nil, 0, errors.New("invalid rate limit configuration")
		}
		if err := rows.Close(); err != nil {
			return nil, 0, err
		}
		return a.limitCount(ctx, limit, domainID, ip, path, fmt.Sprintf("%d:%s", limit.id, ip))
	}
	if err := rows.Err(); err != nil {
		return nil, 0, err
	}
	if defaultRequests > 0 {
		return a.limitCount(ctx, rateLimit{requests: defaultRequests, seconds: 60}, domainID, ip, path,
			fmt.Sprintf("domain:%d:%s", domainID, ip))
	}
	return nil, 0, nil
}

func (a *app) limitCount(ctx context.Context, limit rateLimit, domainID int64, ip, path, key string) (*rateLimit, int64, error) {
	count, err := incrementRate.Run(ctx, a.redis, []string{"ratelimit:" + key}, limit.seconds).Int64()
	if err != nil {
		return nil, 0, err
	}
	if count > limit.requests {
		if err := a.recordViolation(ctx, key, domainID, ip, path, count); err != nil {
			log.Printf("rate limit violation: %v", err)
		}
	}
	return &limit, count, nil
}

func canonicalRatePath(value string) string {
	clean := path.Clean(value)
	if clean != "/" && strings.HasSuffix(value, "/") {
		clean += "/"
	}
	return clean
}

func routeMatches(route, requestPath string) bool {
	if route == "" || route == "*" {
		return true
	}
	requestPath = canonicalRatePath(requestPath)
	if prefix, wildcard := strings.CutSuffix(route, "*"); wildcard && strings.HasSuffix(prefix, "/") {
		return strings.HasPrefix(requestPath, canonicalRatePath(prefix))
	}
	return canonicalRatePath(route) == requestPath
}

func (a *app) recordReputation(ctx context.Context, id int64, ip, action string) {
	tx, err := a.db.BeginTx(ctx, nil)
	if err == nil {
		defer tx.Rollback()
		err = records.SaveReputation(ctx, tx, id, ip, action)
		if err == nil {
			err = tx.Commit()
		}
	}
	if err != nil {
		log.Printf("IP reputation: %v", err)
	}
}

func autoBlockKey(domainID int64, ip string) string {
	return records.TemporaryBanPrefix(domainID) + ip
}

func (a *app) recordBlock(ctx context.Context, id int64, ip string, result decision) {
	if err := a.redis.Set(ctx, autoBlockKey(id, ip), result.reason, 30*time.Minute).Err(); err != nil {
		log.Printf("persist automatic IP block: %v", err)
	}
	a.recordReputation(ctx, id, ip, "blocked")
	if _, err := a.db.ExecContext(ctx, `INSERT INTO threat_intelligence_threatintelligence
		(ip_address,source,category,risk_score,description,active,first_seen,last_updated)
		VALUES ($1,'Internal',left($2,150),$3,$2,true,now(),now())
		ON CONFLICT (ip_address) DO UPDATE SET source=EXCLUDED.source,category=EXCLUDED.category,
			risk_score=GREATEST(threat_intelligence_threatintelligence.risk_score,EXCLUDED.risk_score),
			description=EXCLUDED.description,active=true,last_updated=now()`, ip, result.reason, min(result.score, 100)); err != nil {
		log.Printf("threat intelligence: %v", err)
	}
	severity := "HIGH"
	switch {
	case result.score >= 90:
		severity = "CRITICAL"
	case result.score < 75:
		severity = "MEDIUM"
	}
	if _, err := a.db.ExecContext(ctx, `INSERT INTO incident_incident
		(domain_id,source_ip,title,description,severity,status,created_at)
		VALUES ($1,$2,'Security Attack Detected',$3,$4,'OPEN',now())`, id, ip, result.reason, severity); err != nil {
		log.Printf("incident: %v", err)
	}
}

type responseLog struct {
	http.ResponseWriter
	status int
	size   int
}

func (w *responseLog) Unwrap() http.ResponseWriter { return w.ResponseWriter }

func (w *responseLog) WriteHeader(status int) {
	if status >= 200 && w.status == 0 {
		w.status = status
	}
	w.ResponseWriter.WriteHeader(status)
}

func (w *responseLog) Write(p []byte) (int, error) {
	if w.status == 0 {
		w.status = http.StatusOK
	}
	n, err := w.ResponseWriter.Write(p)
	w.size += n
	return n, err
}

func (a *app) recordLog(r *http.Request, w *responseLog, d domain, ip, content string, result decision, start time.Time, checkedCountry *string, trace decisionTrace) {
	ctx, cancel := context.WithTimeout(context.WithoutCancel(r.Context()), 2*time.Second)
	defer cancel()
	var country string
	if checkedCountry != nil {
		country = *checkedCountry
	} else if addr, err := netip.ParseAddr(ip); err == nil && permittedOriginAddress(addr, false) {
		lookup, cancelLookup := context.WithTimeout(ctx, 250*time.Millisecond)
		country, _ = a.lookupCountry(lookup, ip)
		cancelLookup()
	}
	status := w.status
	if status == 0 {
		status = http.StatusOK
	}
	features := predictor.ContentFeatures(content)
	query := `INSERT INTO logs (
		ip, domain_id, content, method, url, query_string, status_code, response_time,
		request_size, response_size, action, risk_score, attack, attack_type, country,
		city, content_type, user_agent, length, cookie, accept, sql_keyword_count,
		xss_keyword_count, traversal_count, special_char_count, encoded_char_count,
		payload_length, classification, payload, created_at%s
	) VALUES ($1,$2,'',left($3,10),NULLIF($4,''),NULL,$5,$6,$7,$8,$9,$10,$11,left($12,100),
		NULLIF(left($13,100),''),NULL,NULLIF($14,''),'',$15,'','',$16,$17,$18,$19,$20,$21,$22,NULL,NOW()%s)`
	var loggedPath string
	if a.logPaths {
		loggedPath = r.URL.EscapedPath()
		if len(loggedPath) > 2048 {
			loggedPath = loggedPath[:2048]
		}
	}
	args := []any{
		ip, d.ID, r.Method, loggedPath, status, time.Since(start).Milliseconds(),
		max(r.ContentLength, int64(len(content))), w.size, result.action, result.score,
		result.action == "block" || result.action == "rate_limit", result.reason, country,
		logContentType(r.Header.Get("Content-Type")), fmt.Sprintf("Content-Length:%d", features["length"]),
		features["sql_keyword_count"], features["xss_keyword_count"], features["traversal_count"],
		features["special_char_count"], features["encoded_char_count"], len(content), strings.ToUpper(result.action),
	}
	trace.add("final", result.action, result.reason)
	column, value := "", ""
	if ready, err := a.ensureDecisionTrace(ctx); err != nil {
		log.Printf("request trace storage: %v", err)
	} else if ready {
		if raw, err := json.Marshal(trace); err == nil {
			column, value = ", decision_trace", ", $23"
			args = append(args, string(raw))
		}
	}
	_, err := a.db.ExecContext(ctx, fmt.Sprintf(query, column, value), args...)
	if err != nil {
		log.Printf("request log: %v", err)
	}
}
