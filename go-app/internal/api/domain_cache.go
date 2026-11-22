package api

import (
	"context"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
)

// Challenge keys embed a random token, so check their ownership in Redis
// before removing the hash or its associated redirect.
var resetDomainCacheBatch = redis.NewScript(`
local removed = 0
local direct = tonumber(ARGV[2])
local challenge = 'spiderwall:challenge:'
for i, key in ipairs(KEYS) do
  if i <= direct then
    removed = removed + redis.call('UNLINK', key)
  elseif redis.call('TYPE', key).ok == 'hash' and redis.call('HGET', key, 'domain_id') == ARGV[1] then
    removed = removed + redis.call('UNLINK', key)
    if string.sub(key, 1, #challenge) == challenge then
      removed = removed + redis.call('UNLINK', 'spiderwall:challenge-redirect:' .. string.sub(key, #challenge + 1))
    end
  end
end
return removed
`)

func (a *API) resetDomainCache(w http.ResponseWriter, r *http.Request, u user, id int64) {
	if origin := r.Header.Get("Origin"); origin != "" {
		target, err := url.Parse(origin)
		_, proto := a.clientIP(r)
		if err != nil || !strings.EqualFold(target.Host, r.Host) || target.Scheme != proto {
			configError(w, http.StatusForbidden, "Cache resets require a same-origin request.")
			return
		}
	}
	allowed, err := configExists(r, a.db, u, id)
	if configDBError(w, err, "Domain cache") {
		return
	}
	if !allowed {
		configError(w, http.StatusNotFound, "Domain not found.")
		return
	}
	if a.options.Redis == nil {
		configError(w, http.StatusServiceUnavailable, "Redis is unavailable.")
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	rows, err := a.db.QueryContext(ctx, "SELECT id FROM rate_limit_ratelimit WHERE domain_id=$1", id)
	if configDBError(w, err, "Domain cache") {
		return
	}
	rules := make(map[string]bool)
	for rows.Next() {
		var ruleID int64
		if err := rows.Scan(&ruleID); err != nil {
			rows.Close()
			configDBError(w, err, "Domain cache")
			return
		}
		rules[strconv.FormatInt(ruleID, 10)] = true
	}
	rows.Close()
	if configDBError(w, rows.Err(), "Domain cache") {
		return
	}

	removed, err := clearDomainCache(ctx, a.options.Redis, strconv.FormatInt(id, 10), rules)
	if err != nil {
		configError(w, http.StatusServiceUnavailable, "Cache reset did not complete. Some entries may already be cleared. Try again.")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	configData(w, http.StatusOK, map[string]int64{"removed": removed}, "Domain cache cleared.")
}

func clearDomainCache(ctx context.Context, client *redis.Client, domain string, rules map[string]bool) (int64, error) {
	var cursor uint64
	var removed int64
	for {
		keys, next, err := client.Scan(ctx, cursor, "", 128).Result()
		if err != nil {
			return removed, err
		}
		direct := make([]string, 0, len(keys))
		ownedHashes := make([]string, 0, len(keys))
		for _, key := range keys {
			switch {
			case domainCacheKey(key, domain, rules):
				direct = append(direct, key)
			case strings.HasPrefix(key, "spiderwall:challenge:"), strings.HasPrefix(key, "spiderwall:challenge-pass:"):
				ownedHashes = append(ownedHashes, key)
			}
		}
		if len(direct)+len(ownedHashes) > 0 {
			count, err := resetDomainCacheBatch.Run(ctx, client, append(direct, ownedHashes...), domain, len(direct)).Int64()
			if err != nil {
				return removed, err
			}
			removed += count
		}
		if next == 0 {
			return removed, nil
		}
		cursor = next
	}
}

func domainCacheKey(key, domain string, rules map[string]bool) bool {
	for _, prefix := range []string{
		"spiderwall:challenge-issue:", "spiderwall:auto-block:", "spiderwall:waf-denials:",
		"ratelimit:domain:", "ratelimit:recorded:domain:",
	} {
		if strings.HasPrefix(key, prefix+domain+":") {
			return true
		}
	}
	key, ok := strings.CutPrefix(key, "ratelimit:")
	if !ok {
		return false
	}
	key, _ = strings.CutPrefix(key, "recorded:")
	rule, _, ok := strings.Cut(key, ":")
	return ok && rules[rule]
}
