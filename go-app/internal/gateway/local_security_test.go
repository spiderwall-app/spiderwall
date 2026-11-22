package gateway

import (
	"bufio"
	"bytes"
	"encoding/base64"
	"encoding/binary"
	"errors"
	"html"
	"image/png"
	"io"
	"net"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"
)

func TestClamdStreamVerdicts(t *testing.T) {
	for _, tc := range []struct {
		reply           string
		malware, failed bool
	}{
		{"stream: OK", false, false},
		{"stream: LocalFixture FOUND", true, true},
		{"stream: scan limit exceeded ERROR", false, true},
	} {
		client, server := net.Pipe()
		_ = client.SetDeadline(time.Now().Add(time.Second))
		received := make(chan string, 1)
		go func() {
			defer server.Close()
			reader := bufio.NewReader(server)
			command, err := reader.ReadString(0)
			if err != nil || command != "zINSTREAM\x00" {
				received <- ""
				return
			}
			var data bytes.Buffer
			for {
				var size uint32
				if err := binary.Read(reader, binary.BigEndian, &size); err != nil {
					received <- ""
					return
				}
				if size == 0 {
					break
				}
				if _, err := io.CopyN(&data, reader, int64(size)); err != nil {
					received <- ""
					return
				}
			}
			received <- data.String()
			_, _ = io.WriteString(server, tc.reply+"\x00")
		}()
		err := scanClamdStream(client, strings.NewReader("harmless local file"))
		_ = client.Close()
		if got := <-received; got != "harmless local file" {
			t.Fatalf("scanner received %q", got)
		}
		if (err != nil) != tc.failed || errors.Is(err, errMalware) != tc.malware {
			t.Errorf("%q returned %v", tc.reply, err)
		}
	}
}

func TestChallengeRenderedAsLocalImage(t *testing.T) {
	const answer = "781234"
	w := httptest.NewRecorder()
	renderChallenge(w, 403, "local-session", answer)
	body := w.Body.String()
	if strings.Contains(body, ">"+answer+"<") || strings.Contains(body, "https://") {
		t.Fatal("challenge exposed its answer as text or referenced an external service")
	}
	_, encoded, ok := strings.Cut(body, "data:image/png;base64,")
	if !ok {
		t.Fatal("missing challenge image")
	}
	encoded, _, _ = strings.Cut(encoded, "\"")
	image, err := base64.StdEncoding.DecodeString(html.UnescapeString(encoded))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := png.Decode(bytes.NewReader(image)); err != nil {
		t.Fatal(err)
	}
}

func TestBotDetectionSignals(t *testing.T) {
	req := httptest.NewRequest("GET", "http://example.test/", nil)
	req.Header.Set("User-Agent", "HeadlessChrome test")
	if !automatedClient(req) {
		t.Fatal("known automation should be challenged")
	}
	req.Header.Set("User-Agent", "Mozilla/5.0")
	req.Header.Set("Sec-Fetch-Mode", "navigate")
	if !automatedClient(req) {
		t.Fatal("incomplete navigation metadata should be challenged")
	}
	req.Header.Set("Accept", "text/html")
	req.Header.Set("Sec-Fetch-Dest", "document")
	if automatedClient(req) {
		t.Fatal("ordinary browser navigation should pass")
	}
}

func TestPackagedCountryDatabase(t *testing.T) {
	file := os.Getenv("GEOIP_TEST_DATABASE")
	if file == "" {
		t.Skip("set GEOIP_TEST_DATABASE to the DB-IP snapshot")
	}
	db, err := openCountryDatabase(file)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	for _, address := range []string{"8.8.8.8", "2001:4860:4860::8888"} {
		country, err := db.country(address)
		if err != nil || len(country) != 2 {
			t.Errorf("%s returned %q: %v", address, country, err)
		}
	}
}
