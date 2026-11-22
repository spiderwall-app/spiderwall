package gateway

import (
	"context"
	"fmt"
	"io"
	"net"
	"net/http"
	"sync/atomic"
	"time"
)

var latencyBounds = [...]time.Duration{
	5 * time.Millisecond, 10 * time.Millisecond, 25 * time.Millisecond, 50 * time.Millisecond,
	100 * time.Millisecond, 250 * time.Millisecond, 500 * time.Millisecond, time.Second, 2500 * time.Millisecond, 5 * time.Second,
}

type latencyHistogram struct {
	buckets [len(latencyBounds) + 1]atomic.Uint64
	nanos   atomic.Uint64
}

func (h *latencyHistogram) observe(start time.Time) {
	elapsed := time.Since(start)
	for i, bound := range latencyBounds {
		if elapsed <= bound {
			h.buckets[i].Add(1)
			break
		}
	}
	h.nanos.Add(uint64(elapsed))
	h.buckets[len(latencyBounds)].Add(1)
}

func (h *latencyHistogram) write(w io.Writer, metric, label string) {
	var count uint64
	for i, bound := range latencyBounds {
		count += h.buckets[i].Load()
		fmt.Fprintf(w, "%s_bucket{%sle=%q} %d\n", metric, label, fmt.Sprint(bound.Seconds()), count)
	}
	total := max(count, h.buckets[len(latencyBounds)].Load())
	fmt.Fprintf(w, "%s_bucket{%sle=\"+Inf\"} %d\n", metric, label, total)
	labels := ""
	if label != "" {
		labels = "{" + label[:len(label)-1] + "}"
	}
	fmt.Fprintf(w, "%s_count%s %d\n", metric, labels, total)
	fmt.Fprintf(w, "%s_sum%s %f\n", metric, labels, float64(h.nanos.Load())/float64(time.Second))
}

type gatewayMetrics struct {
	active                                                                                atomic.Int64
	overload                                                                              atomic.Uint64
	status                                                                                [6]atomic.Uint64
	request, policy, ipPolicy, rateLimit, rules, log, modsec, xgboost, origin, uploadScan latencyHistogram
}

func (a *app) monitoringHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /livez", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.WriteHeader(http.StatusOK)
	})
	mux.HandleFunc("GET /readyz", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		var schemaReady bool
		err := a.db.QueryRowContext(ctx, `SELECT to_regclass('domains') IS NOT NULL
			AND to_regclass('logs') IS NOT NULL AND to_regclass('domain_policy_domainpolicy') IS NOT NULL`).Scan(&schemaReady)
		switch {
		case err != nil || !schemaReady:
			http.Error(w, "PostgreSQL unavailable or schema missing", http.StatusServiceUnavailable)
		case a.redis.Ping(ctx).Err() != nil:
			http.Error(w, "Redis unavailable", http.StatusServiceUnavailable)
		case a.scanner != "" && !scannerReady(ctx, a.scanner):
			http.Error(w, "ClamAV unavailable", http.StatusServiceUnavailable)
		default:
			w.WriteHeader(http.StatusOK)
		}
	})
	mux.HandleFunc("GET /metrics", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain; version=0.0.4; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		m := &a.metrics
		fmt.Fprintln(w, "# TYPE spiderwall_requests_total counter")
		for class := 1; class < len(m.status); class++ {
			fmt.Fprintf(w, "spiderwall_requests_total{status_class=\"%dxx\"} %d\n", class, m.status[class].Load())
		}
		fmt.Fprintf(w, "# TYPE spiderwall_in_flight_requests gauge\nspiderwall_in_flight_requests %d\n", m.active.Load())
		fmt.Fprintf(w, "# TYPE spiderwall_overload_rejections_total counter\nspiderwall_overload_rejections_total %d\n", m.overload.Load())
		fmt.Fprintln(w, "# TYPE spiderwall_request_duration_seconds histogram")
		m.request.write(w, "spiderwall_request_duration_seconds", "")
		fmt.Fprintln(w, "# TYPE spiderwall_stage_duration_seconds histogram")
		for _, stage := range []struct {
			name string
			h    *latencyHistogram
		}{
			{"domain_policy", &m.policy}, {"client_ip_policy", &m.ipPolicy}, {"rate_limit", &m.rateLimit},
			{"global_rules", &m.rules}, {"request_log", &m.log}, {"modsecurity_request", &m.modsec},
			{"xgboost", &m.xgboost}, {"origin_response_headers", &m.origin}, {"upload_scan", &m.uploadScan},
		} {
			stage.h.write(w, "spiderwall_stage_duration_seconds", "stage="+fmt.Sprintf("%q", stage.name)+",")
		}
		stats := a.db.Stats()
		fmt.Fprintf(w, "# TYPE spiderwall_postgres_connections_in_use gauge\nspiderwall_postgres_connections_in_use %d\n", stats.InUse)
		fmt.Fprintf(w, "# TYPE spiderwall_postgres_wait_total counter\nspiderwall_postgres_wait_total %d\n", stats.WaitCount)
		fmt.Fprintf(w, "# TYPE spiderwall_postgres_wait_seconds_total counter\nspiderwall_postgres_wait_seconds_total %f\n", stats.WaitDuration.Seconds())
	})
	return mux
}

func scannerReady(ctx context.Context, addr string) bool {
	conn, err := (&net.Dialer{}).DialContext(ctx, "tcp", addr)
	if err != nil {
		return false
	}
	defer conn.Close()
	if deadline, ok := ctx.Deadline(); ok {
		_ = conn.SetDeadline(deadline)
	}
	if _, err = io.WriteString(conn, "nPING\n"); err != nil {
		return false
	}
	var reply [5]byte
	_, err = io.ReadFull(conn, reply[:])
	return err == nil && string(reply[:]) == "PONG\n"
}

type measuredOrigin struct {
	next    http.RoundTripper
	latency *latencyHistogram
}

func (m measuredOrigin) RoundTrip(r *http.Request) (*http.Response, error) {
	start := time.Now()
	defer m.latency.observe(start)
	return m.next.RoundTrip(r)
}
