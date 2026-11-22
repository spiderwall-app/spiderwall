package gateway

import (
	"bytes"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestBrowserOriginPolicy(t *testing.T) {
	r := httptest.NewRequest(http.MethodPost, "https://app.test/form", nil)
	r.Header.Set("Origin", "https://app.test:443")
	if !browserOriginAllowed(r, "https") {
		t.Fatal("same-origin form was rejected")
	}
	r.Header.Set("Origin", "https://other.test")
	if browserOriginAllowed(r, "https") {
		t.Fatal("cross-origin form was allowed")
	}
	r.Header.Del("Origin")
	r.Header.Set("Sec-Fetch-Site", "cross-site")
	if browserOriginAllowed(r, "https") {
		t.Fatal("cross-site browser request without Origin was allowed")
	}
}

func TestCountryListsUseNamesAndCodes(t *testing.T) {
	if !countryAllowed("United States", []string{"US"}, nil) {
		t.Fatal("the stored country name should match its ISO code")
	}
	if countryAllowed("US", []string{"US"}, []string{"United States"}) {
		t.Fatal("deny list must take precedence over an allow list")
	}
	if countryAllowed("", []string{"US"}, nil) || !countryAllowed("", nil, []string{"US"}) {
		t.Fatal("unexpected decision for an unknown IP location")
	}
}

func TestUploadPolicy(t *testing.T) {
	for _, item := range []struct {
		name    string
		allowed bool
	}{
		{"document.txt", true},
		{"local-test.html", false},
	} {
		var body bytes.Buffer
		writer := multipart.NewWriter(&body)
		part, err := writer.CreateFormFile("file", item.name)
		if err != nil {
			t.Fatal(err)
		}
		_, _ = part.Write([]byte("A harmless local test document."))
		if err := writer.Close(); err != nil {
			t.Fatal(err)
		}
		if got := inspectUploads(writer.FormDataContentType(), body.Bytes()) == nil; got != item.allowed {
			t.Errorf("file %q allowed = %t, want %t", item.name, got, item.allowed)
		}
	}
}

func TestCountryNetworksUseMostSpecificRange(t *testing.T) {
	db, err := readCountryNetworks(strings.NewReader("network,country\n192.0.0.0/8,US\n192.0.2.0/24,CA\n2001:db8::/32,DE\n"))
	if err != nil {
		t.Fatal(err)
	}
	for ip, want := range map[string]string{"192.0.2.5": "CA", "192.1.1.1": "US", "2001:db8::1": "DE", "198.51.100.1": ""} {
		if got := db.lookup(ip); got != want {
			t.Errorf("%s country = %q, want %q", ip, got, want)
		}
	}
}
