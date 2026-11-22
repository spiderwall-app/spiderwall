package gateway

import (
	"net/http"
	"net/netip"
	"net/url"
	"testing"
)

func TestOriginAddressPolicy(t *testing.T) {
	for _, tc := range []struct {
		ip            string
		private, want bool
	}{
		{"8.8.8.8", false, true},
		{"127.0.0.1", false, false},
		{"127.0.0.1", true, true},
		{"10.0.0.25", false, false},
		{"100.64.0.25", false, false},
		{"::ffff:10.0.0.25", false, false},
		{"fe80::1", true, false},
		{"ff02::1", true, false},
	} {
		if got := permittedOriginAddress(netip.MustParseAddr(tc.ip), tc.private); got != tc.want {
			t.Errorf("origin %s, private %t: got %t, want %t", tc.ip, tc.private, got, tc.want)
		}
	}
}

func TestStripChallengeCookie(t *testing.T) {
	header := http.Header{"Cookie": {"login=value; spiderwall_challenge=private", "preferred=blue"}}
	stripChallengeCookie(header)
	if got := header.Values("Cookie"); len(got) != 2 || got[0] != "login=value" || got[1] != "preferred=blue" {
		t.Fatalf("unexpected origin cookies: %v", got)
	}
}

func TestAutomaticBlockKeyIsPerDomain(t *testing.T) {
	if autoBlockKey(1, "192.0.2.1") == autoBlockKey(2, "192.0.2.1") {
		t.Fatal("automatic IP blocks must be scoped to the protected domain")
	}
}

func TestDemoOriginRewriteIsScoped(t *testing.T) {
	for _, example := range []struct{ host, origin, want string }{
		{"app.test", "http://127.0.0.1:4000/base?q=1", "http://vulnerable-site:4000/base?q=1"},
		{"app.test", "http://[::1]:4000", "http://vulnerable-site:4000"},
		{"another.test", "http://127.0.0.1:4000", "http://127.0.0.1:4000"},
		{"app.test", "http://127.0.0.1:4001", "http://127.0.0.1:4001"},
	} {
		target, err := url.Parse(example.origin)
		if err != nil {
			t.Fatal(err)
		}
		useDemoOrigin(target, example.host, "app.test")
		if target.String() != example.want {
			t.Fatalf("rewrite for %s: got %s, want %s", example.host, target, example.want)
		}
	}
}
