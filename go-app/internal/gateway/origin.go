package gateway

import (
	"context"
	"errors"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"strings"
	"time"
)

var sharedAddress = netip.MustParsePrefix("100.64.0.0/10")

func permittedOriginAddress(address netip.Addr, allowPrivate bool) bool {
	address = address.Unmap()
	if !address.IsValid() || address.IsUnspecified() || address.IsMulticast() || address.IsLinkLocalUnicast() {
		return false
	}
	if address.IsLoopback() || address.IsPrivate() || sharedAddress.Contains(address) {
		return allowPrivate
	}
	return address.IsGlobalUnicast()
}

func originTransport(allowed string) *http.Transport {
	privateHosts := make(map[string]bool)
	for _, host := range strings.Split(allowed, ",") {
		if host = requestHost(strings.TrimSpace(host)); host != "" {
			privateHosts[host] = true
		}
	}
	transport := http.DefaultTransport.(*http.Transport).Clone()
	transport.Proxy = nil
	transport.ResponseHeaderTimeout = 30 * time.Second
	dialer := net.Dialer{Timeout: 5 * time.Second, KeepAlive: 30 * time.Second}
	transport.DialContext = func(ctx context.Context, network, addr string) (net.Conn, error) {
		host, port, err := net.SplitHostPort(addr)
		if err != nil {
			return nil, err
		}
		ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
		defer cancel()
		addresses, err := net.DefaultResolver.LookupNetIP(ctx, "ip", host)
		if err != nil {
			return nil, err
		}
		private := privateHosts[requestHost(host)]
		var lastErr error
		for _, ip := range addresses {
			if !permittedOriginAddress(ip, private) {
				continue
			}
			// Dial the validated address directly. A second DNS lookup could
			// return an address that was never checked.
			conn, err := dialer.DialContext(ctx, network, net.JoinHostPort(ip.String(), port))
			if err == nil {
				return conn, nil
			}
			lastErr = err
		}
		if lastErr != nil {
			return nil, lastErr
		}
		return nil, errors.New("origin addresses are disallowed")
	}
	return transport
}

func stripChallengeCookie(header http.Header) {
	values := header.Values("Cookie")
	header.Del("Cookie")
	for _, value := range values {
		var retained []string
		for _, part := range strings.Split(value, ";") {
			part = strings.TrimSpace(part)
			name, _, _ := strings.Cut(part, "=")
			if part != "" && strings.TrimSpace(name) != "spiderwall_challenge" {
				retained = append(retained, part)
			}
		}
		if len(retained) > 0 {
			header.Add("Cookie", strings.Join(retained, "; "))
		}
	}
}

// The Docker demo fixture shares the gateway network under its service name.
func useDemoOrigin(target *url.URL, host, demoDomain string) {
	if demoDomain == "" || host != demoDomain || target.Scheme != "http" || target.Port() != "4000" {
		return
	}
	switch target.Hostname() {
	case "localhost", "127.0.0.1", "::1":
		target.Host = "vulnerable-site:4000"
	}
}
