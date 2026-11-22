package gateway

import (
	"bytes"
	"io"
	"net/http"
	"strconv"
)

// Forward the exact inspected bytes with fresh framing. Inbound chunking and
// trailers describe the original wire stream, which has already been consumed.
func replayRequestBody(r *http.Request, body []byte) {
	r.TransferEncoding = nil
	r.Trailer = nil
	r.Header.Del("Transfer-Encoding")
	r.Header.Del("Trailer")
	r.Header.Del("Expect")
	r.Header.Del("Content-Length")
	r.ContentLength = int64(len(body))
	r.GetBody = func() (io.ReadCloser, error) {
		if len(body) == 0 {
			return http.NoBody, nil
		}
		return io.NopCloser(bytes.NewReader(body)), nil
	}
	r.Body, _ = r.GetBody()
	if len(body) != 0 {
		r.Header.Set("Content-Length", strconv.Itoa(len(body)))
	}
}
