package gateway

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestInspectRuleThresholds(t *testing.T) {
	for _, tc := range []struct {
		name   string
		score  int
		action string
	}{
		{"below challenge", 49, "allow"},
		{"challenge", 50, "challenge"},
		{"below block", 74, "challenge"},
		{"block", 75, "block"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "http://app.test/DeMo%2DMaRkEr", nil)
			rules := []rule{
				{Name: "marker", Pattern: "/demo-marker/i", Score: tc.score, Enabled: true},
				{Name: "disabled", Pattern: "demo-marker", Score: 100},
			}
			got := inspect(req, "", rules, defaultPolicy)
			if got.action != tc.action || got.score != tc.score || got.reason != "marker" {
				t.Fatalf("decision = %+v, want action %s and score %d", got, tc.action, tc.score)
			}
		})
	}
}

func TestInspectRejectsInvalidRule(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "http://app.test/", nil)
	got := inspect(req, "", []rule{{Name: "invalid", Pattern: "(", Enabled: true}}, defaultPolicy)
	if got.action != "error" {
		t.Fatalf("decision = %+v, want error", got)
	}
}

func TestRouteMatches(t *testing.T) {
	for _, tc := range []struct {
		route string
		path  string
		want  bool
	}{
		{"*", "/any", true},
		{"/api/status", "/api/status", true},
		{"/api/status", "/api/status/extra", false},
		{"/api/*", "/api/status", true},
		{"/api/*", "/apiv2/status", false},
	} {
		if got := routeMatches(tc.route, tc.path); got != tc.want {
			t.Errorf("routeMatches(%q, %q) = %t, want %t", tc.route, tc.path, got, tc.want)
		}
	}
}

func TestNormalizeKeepsValidEscapesBesideMalformedEscapes(t *testing.T) {
	got := normalize("Q=%44emo%20Marker & note=%ZZ")
	if got != "q=demo marker & note=%zz" {
		t.Fatalf("normalize = %q", got)
	}
}

func TestInspectUsesPolicyThresholds(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "http://app.test/demo-marker", nil)
	settings := defaultPolicy
	settings.challenge, settings.block = 70, 90
	rules := []rule{{Name: "demo", Pattern: "demo-marker", Score: 80, Enabled: true}}
	if result := inspect(req, "", rules, settings); result.action != "challenge" {
		t.Fatalf("decision = %+v", result)
	}
}

func TestCanonicalRatePath(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "http://app.test/api/%73tatus", nil)
	if !routeMatches("/api/status", req.URL.Path) || !routeMatches("/api/*", "/api//status") {
		t.Fatal("canonical path must match the configured rate limit")
	}
}

func TestContentEncodingChecksAllHeaderValues(t *testing.T) {
	headers := http.Header{}
	if !identityContentEncoding(headers) {
		t.Fatal("request with no encoding should be inspectable")
	}
	headers.Add("Content-Encoding", "identity")
	headers.Add("Content-Encoding", "gzip")
	if identityContentEncoding(headers) {
		t.Fatal("request with an unsupported encoding must be rejected")
	}
}

func TestPredictionUsesExplicitLabels(t *testing.T) {
	for _, label := range []string{"1", "BLACKLIST", "THREAT_INTELLIGENCE", "BLOCK"} {
		if !predictionBlocks(label) {
			t.Errorf("explicit attack label %q should promote a challenge", label)
		}
	}
	for _, label := range []string{"0", "ALLOW", "CAPTCHA", "CHALLENGE_PASSED", "ERROR", "RATE_LIMIT", "unknown"} {
		if predictionBlocks(label) {
			t.Errorf("label %q should retain the challenge", label)
		}
	}
}
