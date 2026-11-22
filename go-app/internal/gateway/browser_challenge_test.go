package gateway

import (
	"crypto/sha256"
	"encoding/base64"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestBrowserChallengeCSPMatchesRenderedScript(t *testing.T) {
	w := httptest.NewRecorder()
	renderBrowserChallenge(w, 403, "0069436b-330a-4277-8ab1-96f198d76b15")
	_, script, found := strings.Cut(w.Body.String(), "<script>")
	script, _, closed := strings.Cut(script, "</script>")
	if !found || !closed {
		t.Fatal("missing browser check script")
	}
	hash := sha256.Sum256([]byte(script))
	expected := "'sha256-" + base64.StdEncoding.EncodeToString(hash[:]) + "'"
	if !strings.Contains(w.Header().Get("Content-Security-Policy"), expected) {
		t.Fatal("CSP would block the rendered script")
	}
}
