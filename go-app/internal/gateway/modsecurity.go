package gateway

import (
	"bytes"
	"io"
	"log"
	"mime"
	"net/http"
	"strings"

	"spiderwall/app/internal/modsecurity"
)

const maxCRSResponseBody = 1 << 20

func modSecurityResponseBody(r *http.Response) ([]byte, error) {
	if (r.Request != nil && r.Request.Method == http.MethodHead) || r.StatusCode == http.StatusSwitchingProtocols ||
		r.ContentLength <= 0 || r.ContentLength > maxCRSResponseBody || !identityContentEncoding(r.Header) {
		return nil, nil
	}
	contentType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || !crsResponseType(contentType) {
		return nil, nil
	}
	body, err := io.ReadAll(io.LimitReader(r.Body, maxCRSResponseBody+1))
	if err != nil {
		return nil, err
	}
	if len(body) > maxCRSResponseBody {
		// Retain all bytes for the client if upstream does not honor its length.
		r.Body = &prefixedResponseBody{Reader: io.MultiReader(bytes.NewReader(body), r.Body), Closer: r.Body}
		return nil, nil
	}
	if err := r.Body.Close(); err != nil {
		return nil, err
	}
	r.Body = io.NopCloser(bytes.NewReader(body))
	return body, nil
}

type prefixedResponseBody struct {
	io.Reader
	io.Closer
}

func crsResponseType(contentType string) bool {
	switch strings.ToLower(contentType) {
	case "text/plain", "text/html", "application/json", "application/xml", "text/xml":
		return true
	default:
		return false
	}
}

func (a *app) logModSecurity(domainID int64, phase string, verdict modsecurity.Verdict) {
	if verdict.Blocked || (a.modsecMode == "detect" && verdict.RuleIDs != "") {
		log.Printf("modsecurity domain=%d phase=%s blocked=%t status=%d rules=%s", domainID, phase, verdict.Blocked, verdict.Status, verdict.RuleIDs)
	}
}

type modSecurityResponseBlocked struct{ status int }

func (modSecurityResponseBlocked) Error() string { return "origin response blocked by ModSecurity" }
