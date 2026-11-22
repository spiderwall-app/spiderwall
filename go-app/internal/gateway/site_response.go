package gateway

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
)

type siteResponsePolicy struct {
	Headers map[string]string       `json:"headers"`
	Cookies map[string]cookiePolicy `json:"cookies"`
}

type cookiePolicy struct {
	Secure   bool   `json:"secure"`
	HTTPOnly bool   `json:"http_only"`
	SameSite string `json:"same_site"`
}

func loadSiteResponsePolicies(file string) (map[string]siteResponsePolicy, error) {
	if file == "" {
		return nil, nil
	}
	f, err := os.Open(file)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	raw, err := io.ReadAll(io.LimitReader(f, (1<<20)+1))
	if err != nil || len(raw) > 1<<20 {
		return nil, fmt.Errorf("site response policy must be readable and at most 1 MiB")
	}
	d := json.NewDecoder(strings.NewReader(string(raw)))
	d.DisallowUnknownFields()
	var policies map[string]siteResponsePolicy
	if err := d.Decode(&policies); err != nil {
		return nil, err
	}
	if d.Decode(new(any)) != io.EOF {
		return nil, fmt.Errorf("unexpected content after site response policies")
	}
	for host, policy := range policies {
		exact, err := exactHosts(host)
		if err != nil || !exact[host] || len(exact) != 1 {
			return nil, fmt.Errorf("site response policy requires an exact lowercase hostname: %q", host)
		}
		seen := make(map[string]bool)
		for key, value := range policy.Headers {
			name := http.CanonicalHeaderKey(key)
			switch name {
			case "Content-Security-Policy", "Content-Security-Policy-Report-Only", "Permissions-Policy",
				"Referrer-Policy", "X-Frame-Options", "Strict-Transport-Security",
				"Cross-Origin-Opener-Policy", "Cross-Origin-Embedder-Policy", "Cross-Origin-Resource-Policy":
			default:
				return nil, fmt.Errorf("unsupported site security header %q", key)
			}
			if seen[name] || strings.TrimSpace(value) == "" || strings.IndexFunc(value, func(r rune) bool { return r < 32 || r == 127 }) >= 0 {
				return nil, fmt.Errorf("invalid or duplicate value for header %q", key)
			}
			seen[name] = true
		}
		for name, cookie := range policy.Cookies {
			switch cookie.SameSite {
			case "", "Lax", "Strict":
			case "None":
				if !cookie.Secure {
					return nil, fmt.Errorf("cookie %q needs secure=true for SameSite=None", name)
				}
			default:
				return nil, fmt.Errorf("invalid SameSite for cookie %q", name)
			}
		}
	}
	return policies, nil
}

func (p siteResponsePolicy) apply(headers http.Header, proto string) {
	for key, value := range p.Headers {
		if !strings.EqualFold(key, "Strict-Transport-Security") || proto == "https" {
			headers.Set(key, value)
		}
	}
	for i, line := range headers.Values("Set-Cookie") {
		pieces := strings.Split(line, ";")
		name, _, ok := strings.Cut(strings.TrimSpace(pieces[0]), "=")
		policy, configured := p.Cookies[name]
		if !ok || !configured {
			continue
		}
		attributes := pieces[:1]
		for _, attr := range pieces[1:] {
			key, _, _ := strings.Cut(strings.TrimSpace(attr), "=")
			switch strings.ToLower(key) {
			case "secure":
				if policy.Secure && proto == "https" {
					continue
				}
			case "httponly":
				if policy.HTTPOnly {
					continue
				}
			case "samesite":
				if policy.SameSite != "" && (policy.SameSite != "None" || proto == "https") {
					continue
				}
			}
			attributes = append(attributes, attr)
		}
		if policy.Secure && proto == "https" {
			attributes = append(attributes, " Secure")
		}
		if policy.HTTPOnly {
			attributes = append(attributes, " HttpOnly")
		}
		if policy.SameSite != "" && (policy.SameSite != "None" || proto == "https") {
			attributes = append(attributes, " SameSite="+policy.SameSite)
		}
		headers.Values("Set-Cookie")[i] = strings.Join(attributes, ";")
	}
}
