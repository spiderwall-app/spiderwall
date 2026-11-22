package api

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestAccessUser(t *testing.T) {
	key := []byte("test-key")
	for _, tc := range []struct {
		name, algorithm, kind string
		exp, nbf              int
		key                   []byte
		valid                 bool
	}{
		{"access", "HS256", "access", 200, 10, key, true},
		{"refresh", "HS256", "refresh", 200, 10, key, false},
		{"expired", "HS256", "access", 100, 10, key, false},
		{"future", "HS256", "access", 200, 110, key, false},
		{"wrong algorithm", "HS512", "access", 200, 10, key, false},
		{"wrong signer", "HS256", "access", 200, 10, []byte("other"), false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			base := base64.RawURLEncoding
			header := base.EncodeToString([]byte(fmt.Sprintf(`{"alg":%q}`, tc.algorithm)))
			body := base.EncodeToString([]byte(fmt.Sprintf(`{"user_id":"42","token_type":%q,"exp":%d,"nbf":%d,"jti":"test-id"}`, tc.kind, tc.exp, tc.nbf)))
			input := header + "." + body
			mac := hmac.New(sha256.New, tc.key)
			mac.Write([]byte(input))
			id, err := accessUser(key, input+"."+base.EncodeToString(mac.Sum(nil)), 100)
			if (err == nil) != tc.valid || (tc.valid && id != 42) {
				t.Fatalf("got user %d, error %v", id, err)
			}
		})
	}
}

func TestFallbackAndAuthentication(t *testing.T) {
	fallback := http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(204) })
	h := New(nil, "test-key", nil, Options{}).Wrap(fallback)
	for _, tc := range []struct {
		method, path, apiKey string
		status               int
	}{
		{"GET", "/api/v1/domains/", "", 401},
		{"GET", "/api/v1/domains/42", "", 401},
		{"PATCH", "/api/v1/domains/42", "", 401},
		{"DELETE", "/api/v1/domains/42", "", 401},
		{"GET", "/api/v1/users/me", "", 401},
		{"GET", "/api/v1/domains/", string(make([]byte, 256)), 401},
	} {
		w := httptest.NewRecorder()
		req := httptest.NewRequest(tc.method, tc.path, nil)
		req.Header.Set("X-API-Key", tc.apiKey)
		h.ServeHTTP(w, req)
		if w.Code != tc.status {
			t.Errorf("%s %s returned %d, want %d", tc.method, tc.path, w.Code, tc.status)
		}
	}
}
