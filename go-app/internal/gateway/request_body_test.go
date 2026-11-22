package gateway

import (
	"bytes"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestReplayMutationBody(t *testing.T) {
	for _, method := range []string{"POST", "PUT", "PATCH", "DELETE"} {
		t.Run(method, func(t *testing.T) {
			body := []byte("message=hello")
			r := httptest.NewRequest(method, "http://app.test/test", nil)
			r.TransferEncoding = []string{"chunked"}
			r.Trailer = http.Header{"X-Note": {"old trailer"}}
			r.Header.Set("Expect", "100-continue")
			replayRequestBody(r, body)
			got, err := io.ReadAll(r.Body)
			if err != nil || !bytes.Equal(got, body) || r.ContentLength != int64(len(body)) ||
				len(r.TransferEncoding) != 0 || len(r.Trailer) != 0 || r.Header.Get("Expect") != "" {
				t.Fatalf("unexpected forwarded request body or framing")
			}
		})
	}
}
