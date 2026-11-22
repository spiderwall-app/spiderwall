package gateway

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestGatewayRouting(t *testing.T) {
	handler := func(status int) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(status) }
	}
	g := gateway("spiderwall.test", handler(204), handler(200), handler(202))
	for _, tc := range []struct {
		url  string
		want int
	}{
		{"http://spiderwall.test/settings/overview", 200},
		{"http://SPIDERWALL.TEST:80/api/v1/users/?limit=10", 202},
		{"http://spiderwall.test/uploads/avatar.png", 202},
		{"http://spiderwall.test/api", 202},
		{"http://app.test/api/v1/users/", 204},
	} {
		w := httptest.NewRecorder()
		g.ServeHTTP(w, httptest.NewRequest(http.MethodGet, tc.url, nil))
		if w.Code != tc.want {
			t.Errorf("%s got status %d, want %d", tc.url, w.Code, tc.want)
		}
	}
}

func TestDashboardFiles(t *testing.T) {
	root := t.TempDir()
	if err := os.Mkdir(filepath.Join(root, "assets"), 0755); err != nil {
		t.Fatal(err)
	}
	for name, content := range map[string]string{"index.html": "dashboard", "assets/app.js": "script"} {
		if err := os.WriteFile(filepath.Join(root, name), []byte(content), 0644); err != nil {
			t.Fatal(err)
		}
	}
	h := dashboardFiles(root)
	for _, tc := range []struct {
		path, body, cache string
		status            int
	}{
		{"/", "dashboard", "no-cache", 200},
		{"/users/settings", "dashboard", "no-cache", 200},
		{"/assets/app.js", "script", "public, max-age=31536000, immutable", 200},
		{"/assets/missing.js", "", "", 404},
		{"/%2e%2e/index.html", "", "", 404},
	} {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest(http.MethodGet, tc.path, nil))
		if w.Code != tc.status || w.Header().Get("Cache-Control") != tc.cache || (tc.body != "" && w.Body.String() != tc.body) {
			t.Errorf("%s got status %d, cache %q and body %q", tc.path, w.Code, w.Header().Get("Cache-Control"), w.Body.String())
		}
	}
}
