package gateway

import (
	"bytes"
	"context"
	"database/sql"
	_ "embed"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"mime/multipart"
	"net/http"
	"net/url"
	"path"
	"slices"
	"strings"
)

func (p policy) allowsMethod(method string) bool {
	if method == http.MethodConnect || method == http.MethodTrace {
		return false
	}
	return len(p.methods) == 0 || slices.Contains(p.methods, method) ||
		(method == http.MethodHead && slices.Contains(p.methods, http.MethodGet))
}

func browserOriginAllowed(r *http.Request, proto string) bool {
	switch r.Method {
	case http.MethodGet, http.MethodHead, http.MethodOptions:
		return true
	}
	if strings.EqualFold(r.Header.Get("Sec-Fetch-Site"), "cross-site") {
		return false
	}
	expected := proto + "://" + r.Host
	if origins := r.Header.Values("Origin"); len(origins) != 0 {
		return len(origins) == 1 && sameOrigin(origins[0], expected)
	}
	if referer := r.Referer(); referer != "" {
		return sameOrigin(referer, expected)
	}
	return !strings.EqualFold(r.Header.Get("Sec-Fetch-Site"), "same-site")
}

func sameOrigin(source, expected string) bool {
	a, err := url.Parse(source)
	if err != nil || a.User != nil || a.Hostname() == "" {
		return false
	}
	b, err := url.Parse(expected)
	if err != nil || b.Hostname() == "" {
		return false
	}
	port := func(u *url.URL) string {
		if u.Port() != "" {
			return u.Port()
		}
		if u.Scheme == "https" {
			return "443"
		}
		return "80"
	}
	return a.Scheme == b.Scheme && strings.EqualFold(a.Hostname(), b.Hostname()) && port(a) == port(b)
}

//go:embed countries.json
var countryNamesJSON []byte

var countryNames = func() map[string]string {
	var names map[string]string
	if err := json.Unmarshal(countryNamesJSON, &names); err != nil {
		panic(err)
	}
	return names
}()

func countryCode(value string) string {
	value = strings.TrimSpace(value)
	if code := countryNames[strings.ToLower(value)]; code != "" {
		return code
	}
	return strings.ToUpper(value)
}

func countryAllowed(country string, allow, deny []string) bool {
	country = countryCode(country)
	contains := func(entries []string) bool {
		return country != "" && slices.ContainsFunc(entries, func(entry string) bool {
			return countryCode(entry) == country
		})
	}
	return !contains(deny) && (len(allow) == 0 || contains(allow))
}

func (a *app) lookupCountry(ctx context.Context, ip string) (string, error) {
	var country string
	err := a.db.QueryRowContext(ctx, `SELECT country FROM geoip_geoip WHERE ip_address=$1
		ORDER BY updated_at DESC,id DESC LIMIT 1`, ip).Scan(&country)
	if errors.Is(err, sql.ErrNoRows) || (err == nil && country == "") {
		if country := a.countries.lookup(ip); country != "" {
			return country, nil
		}
		return a.geoDB.country(ip)
	}
	return country, err
}

func inspectUploads(contentType string, body []byte) error {
	if !strings.HasPrefix(strings.ToLower(strings.TrimSpace(contentType)), "multipart/") {
		return nil
	}
	kind, params, err := mime.ParseMediaType(contentType)
	if err != nil || kind != "multipart/form-data" || params["boundary"] == "" {
		return errors.New("unsupported or malformed multipart upload")
	}
	reader := multipart.NewReader(bytes.NewReader(body), params["boundary"])
	for {
		part, err := reader.NextRawPart()
		if errors.Is(err, io.EOF) {
			return nil
		}
		if err != nil {
			return errors.New("malformed multipart upload")
		}
		partType := strings.ToLower(part.Header.Get("Content-Type"))
		if strings.HasPrefix(partType, "multipart/") || part.Header.Get("Content-Transfer-Encoding") != "" ||
			part.FormName() == "" {
			return errors.New("unsupported multipart part")
		}
		if filename := part.FileName(); filename != "" {
			name := strings.ToLower(strings.TrimRight(filename, " ."))
			for _, extension := range strings.Split(path.Base(name), ".")[1:] {
				switch extension {
				case "exe", "dll", "com", "msi", "bat", "cmd", "ps1", "sh", "php", "php5", "phtml", "phar", "cgi", "jsp", "aspx", "html", "htm", "svg", "js", "mjs":
					return errors.New("active or executable upload type")
				}
			}
			var prefix [512]byte
			n, err := io.ReadFull(part, prefix[:])
			if err != nil && err != io.EOF && err != io.ErrUnexpectedEOF {
				return errors.New("malformed file upload")
			}
			sniffed := http.DetectContentType(prefix[:n])
			if strings.HasPrefix(sniffed, "text/html") || sniffed == "application/x-msdownload" ||
				bytes.HasPrefix(prefix[:n], []byte{0x7f, 'E', 'L', 'F'}) {
				return errors.New("active or executable upload content")
			}
		}
		if err := part.Close(); err != nil {
			return errors.New("malformed multipart upload")
		}
	}
}

func automatedClient(r *http.Request) bool {
	ua := strings.ToLower(r.UserAgent())
	for _, marker := range []string{"headlesschrome", "phantomjs", "sqlmap", "nikto", "masscan", "nuclei"} {
		if strings.Contains(ua, marker) {
			return true
		}
	}
	// A navigation claim without normal browser headers is an additional
	// automation signal. API clients do not normally send Fetch Metadata.
	if strings.EqualFold(r.Header.Get("Sec-Fetch-Mode"), "navigate") {
		return ua == "" || !strings.Contains(strings.ToLower(r.Header.Get("Accept")), "text/html") ||
			!strings.EqualFold(r.Header.Get("Sec-Fetch-Dest"), "document")
	}
	return false
}
