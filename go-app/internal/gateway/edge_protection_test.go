package gateway

import (
	"net/http"
	"testing"
)

func TestConcurrentRequestsAreScopedAndReleased(t *testing.T) {
	t.Setenv("WAF_MAX_CONCURRENT_REQUESTS", "1")
	p, err := loadEdgeProtection()
	if err != nil {
		t.Fatal(err)
	}
	release, ok := p.acquire(1, "192.0.2.1")
	if !ok {
		t.Fatal("first request rejected")
	}
	if _, ok := p.acquire(1, "192.0.2.1"); ok {
		t.Fatal("second concurrent request admitted")
	}
	other, ok := p.acquire(2, "192.0.2.1")
	if !ok {
		t.Fatal("another domain was limited")
	}
	other()
	release()
	if len(p.active) != 0 {
		t.Fatal("released requests left active entries")
	}
	release, ok = p.acquire(1, "192.0.2.1")
	if !ok {
		t.Fatal("completed request did not free its slot")
	}
	release()
}

func TestResponseHardeningPreservesOriginPolicies(t *testing.T) {
	p := edgeProtection{hstsMaxAge: 300}
	for _, proto := range []string{"http", "https"} {
		t.Run(proto, func(t *testing.T) {
			headers := make(http.Header)
			headers.Set("Server", "origin")
			headers.Set("X-Powered-By", "application")
			headers.Set("Content-Security-Policy", "default-src 'self'")
			headers.Set("Referrer-Policy", "no-referrer")
			p.hardenResponse(headers, proto)
			if headers.Get("Server") != "" || headers.Get("X-Powered-By") != "" || headers.Get("X-Content-Type-Options") != "nosniff" {
				t.Fatalf("unexpected hardening headers: %v", headers)
			}
			if headers.Get("Content-Security-Policy") != "default-src 'self'" || headers.Get("Referrer-Policy") != "no-referrer" {
				t.Fatalf("origin policies were lost: %v", headers)
			}
			want := ""
			if proto == "https" {
				want = "max-age=300"
			}
			if got := headers.Get("Strict-Transport-Security"); got != want {
				t.Fatalf("HSTS = %q, want %q", got, want)
			}
		})
	}
}
