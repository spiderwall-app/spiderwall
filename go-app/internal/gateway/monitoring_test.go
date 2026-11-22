package gateway

import (
	"database/sql"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestSaturatedGatewayRejectsBeforeDomainLookup(t *testing.T) {
	a := &app{maxInFlight: 1}
	a.metrics.active.Store(1)
	w := httptest.NewRecorder()
	a.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "http://app.test/", nil))
	if w.Code != http.StatusServiceUnavailable || w.Header().Get("Retry-After") != "1" {
		t.Fatalf("got HTTP %d with Retry-After %q", w.Code, w.Header().Get("Retry-After"))
	}
	if a.metrics.active.Load() != 1 || a.metrics.policy.buckets[len(latencyBounds)].Load() != 0 {
		t.Fatal("rejected request leaked a slot or reached the domain lookup")
	}
	db, err := sql.Open("postgres", "")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	a.db = db
	w = httptest.NewRecorder()
	a.monitoringHandler().ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/metrics", nil))
	for _, sample := range []string{
		"spiderwall_overload_rejections_total 1",
		"spiderwall_request_duration_seconds_count 1",
		"spiderwall_requests_total{status_class=\"5xx\"} 1",
	} {
		if !strings.Contains(w.Body.String(), sample+"\n") {
			t.Errorf("metrics missing %q", sample)
		}
	}
}
