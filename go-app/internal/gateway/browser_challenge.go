package gateway

import (
	"crypto/sha256"
	"encoding/base64"
	"html/template"
	"net/http"
	"strconv"
)

const browserChallengeScript = `
(async function () {
  const form = document.getElementById("browser-check");
  const message = document.getElementById("check-status");
  const busy = document.querySelector(".spinner");
  if (!globalThis.crypto?.subtle) {
    message.textContent = "Automatic verification needs a secure connection. Use the image check below.";
    busy.hidden = true;
    return;
  }
  const token = form.elements.namedItem("token").value;
  const encoder = new TextEncoder();
  const deadline = performance.now() + 8000;
  try {
    for (let n = 0; n < 131072 && performance.now() < deadline; n += 32) {
      const hashes = await Promise.all(Array.from({length: 32}, (_, i) =>
        crypto.subtle.digest("SHA-256", encoder.encode(token + ":" + (n + i)))));
      const match = hashes.findIndex(hash => {
        const bytes = new Uint8Array(hash);
        return bytes[0] === 0 && (bytes[1] & 240) === 0;
      });
      if (match >= 0) {
        form.elements.namedItem("browser_proof").value = String(n + match);
        form.requestSubmit();
        return;
      }
    }
  } catch (_) {
    // The fallback can still be used if the browser limits cryptographic work.
  }
  message.textContent = "Automatic verification could not finish. Use the image check below.";
  busy.hidden = true;
})();
`

var browserChallengePage = template.Must(template.New("browser-challenge").Parse(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Checking your browser | Spiderwall</title>
<style>` + challengeCSS + `</style></head>
<body><main>
<div class="brand"><span class="mark" aria-hidden="true">S</span>Spiderwall</div>
<div class="content">
<h1>Checking your browser</h1>
<p>We’ll take you to the site automatically once the check is complete.</p>
<div class="checking" role="status"><span class="spinner" aria-hidden="true"></span><span id="check-status">Verifying your browser…</span></div>
<form hidden id="browser-check" action="/_spiderwall/challenge/verify" method="post">
<input type="hidden" name="token" value="{{.Token}}">
<input type="hidden" name="browser_proof">
</form>
<a class="fallback" href="/_spiderwall/challenge?token={{.Token}}&amp;method=image">Use an image code instead</a>
<noscript><p>Enable JavaScript or use the image code to continue.</p></noscript>
</div><footer>Protected by Spiderwall</footer>
</main><script>{{.Script}}</script></body></html>`))

var browserChallengeCSP = func() string {
	hash := sha256.Sum256([]byte(browserChallengeScript))
	return challengeCSP + "; script-src 'sha256-" + base64.StdEncoding.EncodeToString(hash[:]) + "'"
}()

func renderBrowserChallenge(w http.ResponseWriter, status int, token string) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Content-Security-Policy", browserChallengeCSP)
	w.Header().Set("Referrer-Policy", "no-referrer")
	w.WriteHeader(status)
	_ = browserChallengePage.Execute(w, struct {
		Token  string
		Script template.JS
	}{token, template.JS(browserChallengeScript)})
}

func validBrowserProof(token, nonce string) bool {
	n, err := strconv.ParseUint(nonce, 10, 17)
	if err != nil || strconv.FormatUint(n, 10) != nonce {
		return false
	}
	hash := sha256.Sum256([]byte(token + ":" + nonce))
	return hash[0] == 0 && hash[1]&0xf0 == 0
}
