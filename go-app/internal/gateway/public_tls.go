package gateway

import (
	"crypto/tls"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"

	"golang.org/x/crypto/acme/autocert"
)

func exactHosts(value string) (map[string]bool, error) {
	hosts := make(map[string]bool)
	if value == "" {
		return hosts, nil
	}
	for _, item := range strings.Split(value, ",") {
		host := strings.ToLower(strings.TrimSpace(item))
		if len(host) > 253 || net.ParseIP(host) != nil {
			return nil, fmt.Errorf("invalid DNS hostname %q", item)
		}
		for _, label := range strings.Split(host, ".") {
			if len(label) == 0 || len(label) > 63 || label[0] == '-' || label[len(label)-1] == '-' ||
				strings.IndexFunc(label, func(r rune) bool {
					return !(r >= 'a' && r <= 'z' || r >= '0' && r <= '9' || r == '-')
				}) >= 0 {
				return nil, fmt.Errorf("invalid DNS hostname %q", item)
			}
		}
		hosts[host] = true
	}
	return hosts, nil
}

func configurePublicTLS() (string, *tls.Config, *autocert.Manager, error) {
	names := os.Getenv("ACME_HOSTS")
	if names == "" {
		port, certificate, err := loadGatewayTLS()
		if err != nil || port == "" {
			return "", nil, nil, err
		}
		return port, &tls.Config{MinVersion: tls.VersionTLS12, Certificates: []tls.Certificate{certificate}}, nil, nil
	}
	hosts, err := exactHosts(names)
	if err != nil {
		return "", nil, nil, err
	}
	port, err := strconv.ParseUint(os.Getenv("HTTPS_PORT"), 10, 16)
	if err != nil || port == 0 || os.Getenv("ACME_CACHE_DIR") == "" || os.Getenv("ACME_ACCEPT_TOS") != "yes" ||
		os.Getenv("TLS_CERT_FILE") != "" || os.Getenv("TLS_KEY_FILE") != "" {
		return "", nil, nil, fmt.Errorf("ACME needs HTTPS_PORT, ACME_CACHE_DIR and ACME_ACCEPT_TOS=yes and uses its own certificate storage")
	}
	cache := os.Getenv("ACME_CACHE_DIR")
	if err := os.MkdirAll(cache, 0700); err != nil {
		return "", nil, nil, err
	}
	probe, err := os.CreateTemp(cache, ".write-test-*")
	if err != nil {
		return "", nil, nil, fmt.Errorf("ACME cache is not writable: %w", err)
	}
	_ = probe.Close()
	_ = os.Remove(probe.Name())
	allowed := make([]string, 0, len(hosts))
	for host := range hosts {
		allowed = append(allowed, host)
	}
	manager := &autocert.Manager{
		Prompt: autocert.AcceptTOS, Cache: autocert.DirCache(cache),
		HostPolicy: autocert.HostWhitelist(allowed...), Email: os.Getenv("ACME_EMAIL"),
	}
	conf := manager.TLSConfig()
	conf.MinVersion = tls.VersionTLS12
	conf.GetCertificate = func(hello *tls.ClientHelloInfo) (*tls.Certificate, error) {
		if !hosts[strings.ToLower(hello.ServerName)] {
			return nil, fmt.Errorf("certificate hostname is outside ACME_HOSTS")
		}
		return manager.GetCertificate(hello)
	}
	return strconv.FormatUint(port, 10), conf, manager, nil
}

func redirectHTTPS(next http.Handler, hosts map[string]bool, publicPort string, scheme func(*http.Request) (string, string)) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		host := requestHost(r.Host)
		_, proto := scheme(r)
		if !hosts[host] || proto == "https" {
			next.ServeHTTP(w, r)
			return
		}
		if publicPort != "443" {
			host = net.JoinHostPort(host, publicPort)
		}
		target := url.URL{Scheme: "https", Host: host, Path: r.URL.Path, RawPath: r.URL.RawPath, RawQuery: r.URL.RawQuery, ForceQuery: r.URL.ForceQuery}
		http.Redirect(w, r, target.String(), http.StatusPermanentRedirect)
	})
}
