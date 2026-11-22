package gateway

import (
	"io/fs"
	"net"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"
)

func requestHost(host string) string {
	if name, _, err := net.SplitHostPort(host); err == nil {
		host = name
	}
	return strings.ToLower(strings.TrimSuffix(host, "."))
}

func gateway(dashboardHost string, protected, dashboard, api http.Handler) http.Handler {
	admin := dashboardHandler(dashboard, api)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if requestHost(r.Host) != dashboardHost {
			protected.ServeHTTP(w, r)
			return
		}
		admin.ServeHTTP(w, r)
	})
}

func dashboardHandler(dashboard, api http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'")
		for _, prefix := range []string{"/api/", "/uploads/"} {
			if strings.HasPrefix(r.URL.Path, prefix) || r.URL.Path == strings.TrimSuffix(prefix, "/") {
				api.ServeHTTP(w, r)
				return
			}
		}
		dashboard.ServeHTTP(w, r)
	})
}

func dashboardFiles(root string) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			w.Header().Set("Allow", "GET, HEAD")
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		name := strings.TrimPrefix(r.URL.Path, "/")
		if name == "" {
			name = "index.html"
		}
		name = strings.TrimSuffix(name, "/")
		if !fs.ValidPath(name) || strings.ContainsRune(name, '\\') {
			http.NotFound(w, r)
			return
		}
		file, err := os.Open(filepath.Join(root, filepath.FromSlash(name)))
		if err == nil {
			info, statErr := file.Stat()
			if statErr != nil || !info.Mode().IsRegular() {
				_ = file.Close()
				file = nil
			}
		}
		if file == nil {
			if path.Ext(name) != "" || name == "assets" || strings.HasPrefix(name, "assets/") {
				http.NotFound(w, r)
				return
			}
			name = "index.html"
			file, err = os.Open(filepath.Join(root, filepath.FromSlash(name)))
			if err != nil {
				http.Error(w, "Dashboard build unavailable", http.StatusServiceUnavailable)
				return
			}
		}
		defer file.Close()
		info, err := file.Stat()
		if err != nil {
			http.Error(w, "Dashboard build unavailable", http.StatusServiceUnavailable)
			return
		}
		if name == "index.html" {
			w.Header().Set("Cache-Control", "no-cache")
		} else if strings.HasPrefix(name, "assets/") {
			w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		}
		http.ServeContent(w, r, name, info.ModTime(), file)
	})
}
