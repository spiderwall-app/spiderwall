//go:build modsecurity && cgo

package modsecurity

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestNativeInspectsRequestAndResponse(t *testing.T) {
	file := filepath.Join(t.TempDir(), "rules.conf")
	const rules = `SecRuleEngine On
SecRequestBodyAccess On
SecResponseBodyAccess On
SecResponseBodyMimeType text/plain
SecRule REQUEST_HEADERS:X-Policy-Test "@streq review" "id:10011,phase:1,deny,status:403,log"
SecRule ARGS:note "@streq fixture" "id:10012,phase:2,deny,status:403,log"
SecRule RESPONSE_BODY "@contains local-response-fixture" "id:10013,phase:4,deny,status:403,log"
`
	if err := os.WriteFile(file, []byte(rules), 0600); err != nil {
		t.Fatal(err)
	}
	for _, mode := range []string{"enforce", "detect"} {
		t.Run(mode, func(t *testing.T) {
			engine, err := Open(file, mode)
			if err != nil {
				t.Fatal(err)
			}
			defer engine.Close()
			for _, phase := range []string{"request header", "request body", "response body"} {
				tx, err := engine.NewTransaction()
				if err != nil {
					t.Fatal(err)
				}
				r := httptest.NewRequest(http.MethodPost, "http://example.test/", nil)
				var body []byte
				switch phase {
				case "request header":
					r.Header.Set("X-Policy-Test", "review")
				case "request body":
					body = []byte("note=fixture")
					r.ContentLength = int64(len(body))
					r.Header.Set("Content-Type", "application/x-www-form-urlencoded")
				}
				verdict, err := tx.Request(r, body, "192.0.2.21")
				if err == nil && phase == "response body" && !verdict.Blocked {
					response := &http.Response{StatusCode: 200, Proto: "HTTP/1.1", Header: http.Header{"Content-Type": {"text/plain"}}}
					verdict, err = tx.Response(response, []byte("local-response-fixture"))
				}
				tx.Close()
				if err != nil || verdict.Blocked != (mode == "enforce") || verdict.RuleIDs == "" {
					t.Errorf("%s verdict = %+v, error = %v", phase, verdict, err)
				}
			}
		})
	}
}

func TestPackagedCRSAcceptsBenignTraffic(t *testing.T) {
	file := os.Getenv("MODSEC_TEST_CONFIG")
	if file == "" {
		t.Skip("set MODSEC_TEST_CONFIG to a complete CRS configuration")
	}
	engine, err := Open(file, "enforce")
	if err != nil {
		t.Fatal(err)
	}
	defer engine.Close()
	for _, method := range []string{http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete} {
		t.Run(method, func(t *testing.T) {
			tx, err := engine.NewTransaction()
			if err != nil {
				t.Fatal(err)
			}
			defer tx.Close()
			r := httptest.NewRequest(method, "http://example.test/contact", nil)
			body := []byte(`{"message":"Hello from Spiderwall."}`)
			r.Header.Set("User-Agent", "Mozilla/5.0")
			r.Header.Set("Accept", "application/json")
			r.Header.Set("Content-Type", "application/json")
			r.ContentLength = int64(len(body))
			verdict, err := tx.Request(r, body, "192.0.2.21")
			if err != nil || verdict.Blocked {
				t.Fatalf("request verdict = %+v, error = %v", verdict, err)
			}
			resp := &http.Response{StatusCode: 200, Proto: "HTTP/1.1", Header: http.Header{"Content-Type": {"application/json"}}}
			verdict, err = tx.Response(resp, []byte(`{"status":"ok"}`))
			if err != nil || verdict.Blocked {
				t.Fatalf("response verdict = %+v, error = %v", verdict, err)
			}
		})
	}

}
