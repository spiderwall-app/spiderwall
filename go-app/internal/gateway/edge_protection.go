package gateway

import (
	"crypto/tls"
	"fmt"
	"net/http"
	"os"
	"strconv"
	"sync"
)

type clientSlot struct {
	domainID int64
	ip       string
}

type edgeProtection struct {
	maxConcurrent int
	hstsMaxAge    int
	mu            sync.Mutex
	active        map[clientSlot]int
}

func loadEdgeProtection() (*edgeProtection, error) {
	var p edgeProtection
	options := []struct {
		name, fallback string
		target         *int
	}{
		{"WAF_MAX_CONCURRENT_REQUESTS", "32", &p.maxConcurrent},
		{"WAF_HSTS_MAX_AGE", "0", &p.hstsMaxAge},
	}
	for _, option := range options {
		value, err := strconv.Atoi(env(option.name, option.fallback))
		if err != nil || value < 0 {
			return nil, fmt.Errorf("%s must be a non-negative integer", option.name)
		}
		*option.target = value
	}
	return &edgeProtection{
		maxConcurrent: p.maxConcurrent, hstsMaxAge: p.hstsMaxAge,
		active: make(map[clientSlot]int),
	}, nil
}

func (p *edgeProtection) acquire(domainID int64, ip string) (release func(), allowed bool) {
	if p.maxConcurrent == 0 {
		return func() {}, true
	}
	key := clientSlot{domainID: domainID, ip: ip}
	p.mu.Lock()
	defer p.mu.Unlock()
	if p.active[key] >= p.maxConcurrent {
		return nil, false
	}
	p.active[key]++
	return func() {
		p.mu.Lock()
		defer p.mu.Unlock()
		p.active[key]--
		if p.active[key] == 0 {
			delete(p.active, key)
		}
	}, true
}

func (p *edgeProtection) hardenResponse(headers http.Header, proto string) {
	headers.Del("Server")
	headers.Del("X-Powered-By")
	headers.Set("X-Content-Type-Options", "nosniff")
	if headers.Get("Referrer-Policy") == "" {
		headers.Set("Referrer-Policy", "strict-origin-when-cross-origin")
	}
	if proto == "https" && p.hstsMaxAge > 0 && headers.Get("Strict-Transport-Security") == "" {
		headers.Set("Strict-Transport-Security", "max-age="+strconv.Itoa(p.hstsMaxAge))
	}
}

func loadGatewayTLS() (string, tls.Certificate, error) {
	port, certFile, keyFile := os.Getenv("HTTPS_PORT"), os.Getenv("TLS_CERT_FILE"), os.Getenv("TLS_KEY_FILE")
	if port == "" && certFile == "" && keyFile == "" {
		return "", tls.Certificate{}, nil
	}
	number, err := strconv.Atoi(port)
	if err != nil || number < 1 || number > 65535 || certFile == "" || keyFile == "" {
		return "", tls.Certificate{}, fmt.Errorf("set HTTPS_PORT (1–65535), TLS_CERT_FILE and TLS_KEY_FILE together")
	}
	certificate, err := tls.LoadX509KeyPair(certFile, keyFile)
	if err != nil {
		return "", tls.Certificate{}, fmt.Errorf("load gateway TLS key pair: %w", err)
	}
	return strconv.Itoa(number), certificate, nil
}
