package api

import "testing"

func TestDomainCacheKeyBoundaries(t *testing.T) {
	rules := map[string]bool{"5": true}
	for key, want := range map[string]bool{
		"ratelimit:domain:1:2001:db8::1":         true,
		"ratelimit:recorded:domain:1:192.0.2.3":  true,
		"ratelimit:recorded:5:192.0.2.3":         true,
		"ratelimit:55:192.0.2.3":                 false,
		"spiderwall:auto-block:1:192.0.2.3":      true,
		"spiderwall:auto-block:10:192.0.2.3":     false,
		"spiderwall:waf-denials:1:192.0.2.3":     true,
		"spiderwall:challenge-issue:1:192.0.2.3": true,
		"spiderwall:challenge:1:192.0.2.3":       false,
	} {
		if got := domainCacheKey(key, "1", rules); got != want {
			t.Errorf("domainCacheKey(%q) = %t, want %t", key, got, want)
		}
	}
}
