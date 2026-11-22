package gateway

import (
	"net/http"
	"net/http/httptest"
	"slices"
	"testing"
)

func TestHTTPSRedirectUsesConfiguredHostAndPreservesRequestTarget(t *testing.T) {
	hosts, err := exactHosts("app.example.com")
	if err != nil {
		t.Fatal(err)
	}
	next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(http.StatusNoContent) })
	handler := redirectHTTPS(next, hosts, "443", (&app{}).clientIP)
	for _, target := range []string{
		"http://app.example.com:1234/a%2Fb?x=y",
		"http://unknown.example.com/a",
		"https://app.example.com/a",
	} {
		req := httptest.NewRequest(http.MethodPost, target, nil)
		out := httptest.NewRecorder()
		handler.ServeHTTP(out, req)
		if target != "http://app.example.com:1234/a%2Fb?x=y" {
			if out.Code != http.StatusNoContent {
				t.Fatalf("unexpected redirect for %s", target)
			}
			continue
		}
		if out.Code != http.StatusPermanentRedirect || out.Header().Get("Location") != "https://app.example.com/a%2Fb?x=y" {
			t.Fatalf("status %d, location %q", out.Code, out.Header().Get("Location"))
		}
	}
}

func TestSitePolicyKeepsCookieAttributesAndOtherCookies(t *testing.T) {
	policy := siteResponsePolicy{Cookies: map[string]cookiePolicy{
		"session": {Secure: true, HTTPOnly: true, SameSite: "Strict"},
	}}
	headers := http.Header{}
	headers.Add("Set-Cookie", "session=abc; Path=/; SameSite=Lax; Partitioned")
	headers.Add("Set-Cookie", "preferences=xyz; Path=/")
	policy.apply(headers, "https")
	want := []string{"session=abc; Path=/; Partitioned; Secure; HttpOnly; SameSite=Strict", "preferences=xyz; Path=/"}
	if got := headers.Values("Set-Cookie"); !slices.Equal(got, want) {
		t.Fatalf("cookies = %q, want %q", got, want)
	}
}

func TestReputationFeedMatchesIPv4AndIPv6(t *testing.T) {
	set, err := parseIPFeed([]byte("# sample\n192.0.2.0/24\n2001:db8::1 # address\n"))
	if err != nil {
		t.Fatal(err)
	}
	feeds := new(reputationFeeds)
	feeds.active.Store(&[]prefixSet{set})
	for ip, want := range map[string]bool{
		"192.0.2.17": true, "::ffff:192.0.2.17": true, "2001:db8::1": true,
		"192.0.3.17": false, "2001:db8::2": false,
	} {
		if got := feeds.contains(ip); got != want {
			t.Fatalf("contains(%q) = %t, want %t", ip, got, want)
		}
	}
	if _, err := parseIPFeed([]byte("0.0.0.0/0\n")); err == nil {
		t.Fatal("catch-all prefix accepted")
	}
}
