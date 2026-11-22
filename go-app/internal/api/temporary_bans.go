package api

import (
	"context"
	"errors"
	"log"
	"net/http"
	"net/netip"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"

	"spiderwall/app/internal/records"
)

type temporaryBan struct {
	IP        string    `json:"ip"`
	Reason    string    `json:"reason"`
	ExpiresAt time.Time `json:"expires_at"`
}

func (a *API) temporaryBans(w http.ResponseWriter, r *http.Request, u user, domainID int64) {
	allowed, err := configExists(r, a.db, u, domainID)
	if configDBError(w, err, "Temporary bans") {
		return
	}
	if !allowed {
		configError(w, 404, "Domain not found.")
		return
	}
	if a.options.Redis == nil {
		configError(w, 503, "Temporary bans are unavailable.")
		return
	}

	w.Header().Set("Cache-Control", "no-store")
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	prefix := records.TemporaryBanPrefix(domainID)
	if r.Method == http.MethodDelete {
		if origin := r.Header.Get("Origin"); origin != "" {
			target, err := url.Parse(origin)
			_, proto := a.clientIP(r)
			if err != nil || !strings.EqualFold(target.Host, r.Host) || target.Scheme != proto {
				configError(w, 403, "Unblocking requires a same-origin request.")
				return
			}
		}
		addr, err := netip.ParseAddr(r.URL.Query().Get("ip"))
		if err != nil || addr.Zone() != "" {
			configError(w, 400, "Enter a valid IP address.")
			return
		}
		removed, err := a.options.Redis.Del(ctx, prefix+addr.Unmap().String()).Result()
		if temporaryBanRedisError(w, err) {
			return
		}
		configData(w, 200, map[string]bool{"removed": removed != 0}, "Temporary ban cleared.")
		return
	}
	var cursor uint64
	if raw := r.URL.Query().Get("cursor"); raw != "" {
		cursor, err = strconv.ParseUint(raw, 10, 64)
		if err != nil {
			configError(w, 400, "Invalid page cursor.")
			return
		}
	}
	bans := make([]temporaryBan, 0)
	seen := make(map[string]bool)
	for range 16 {
		var keys []string
		keys, cursor, err = a.options.Redis.Scan(ctx, cursor, prefix+"*", 128).Result()
		if temporaryBanRedisError(w, err) {
			return
		}
		if len(keys) > 0 {
			err = appendTemporaryBans(ctx, a.options.Redis, prefix, keys, &bans, seen)
			if temporaryBanRedisError(w, err) {
				return
			}
		}
		if cursor == 0 || len(bans) >= 50 {
			break
		}
	}
	sort.Slice(bans, func(i, j int) bool { return bans[i].ExpiresAt.Before(bans[j].ExpiresAt) })
	next := ""
	if cursor != 0 {
		next = strconv.FormatUint(cursor, 10)
	}
	configData(w, 200, map[string]any{"bans": bans, "next_cursor": next}, "")
}

func appendTemporaryBans(ctx context.Context, client *redis.Client, prefix string, keys []string, bans *[]temporaryBan, seen map[string]bool) error {
	type commands struct {
		ip     string
		reason *redis.StringCmd
		ttl    *redis.DurationCmd
	}
	pipe := client.Pipeline()
	pending := make([]commands, 0, len(keys))
	for _, key := range keys {
		ip, ok := strings.CutPrefix(key, prefix)
		addr, err := netip.ParseAddr(ip)
		if !ok || err != nil || addr.Zone() != "" || seen[ip] {
			continue
		}
		seen[ip] = true
		pending = append(pending, commands{ip, pipe.Get(ctx, key), pipe.PTTL(ctx, key)})
	}
	if len(pending) == 0 {
		return nil
	}
	now := time.Now()
	if _, err := pipe.Exec(ctx); err != nil && !errors.Is(err, redis.Nil) {
		return err
	}
	for _, entry := range pending {
		if err := entry.reason.Err(); err != nil && !errors.Is(err, redis.Nil) {
			return err
		}
		if entry.ttl.Err() != nil {
			return entry.ttl.Err()
		}
		if entry.reason.Err() != nil || entry.ttl.Val() <= 0 {
			continue
		}
		reason := entry.reason.Val()
		if reason == "1" || reason == "" {
			reason = "Reason unavailable"
		}
		*bans = append(*bans, temporaryBan{entry.ip, reason, now.Add(entry.ttl.Val())})
	}
	return nil
}

func temporaryBanRedisError(w http.ResponseWriter, err error) bool {
	if err == nil {
		return false
	}
	log.Printf("temporary bans: %v", err)
	configError(w, 503, "Temporary bans are unavailable. Try again.")
	return true
}
