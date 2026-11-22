package gateway

import (
	"crypto/sha256"
	"encoding/base64"
	"html/template"
	"net/http"
)

const challengeCSS = `
:root{color-scheme:light dark;font:16px/1.5 system-ui,sans-serif;--bg:#fff6f6;--card:#fff;--ink:#25181a;--muted:#66565a;--line:#eddbde;--soft:#fff1f2;--red:#c91520;--button:#e41c28}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:24px;color:var(--ink);background:radial-gradient(ellipse at top,var(--soft),var(--bg) 70%)}
main{width:min(100%,460px);border:1px solid var(--line);border-radius:24px;background:var(--card);box-shadow:0 22px 70px #39131a12;overflow:hidden}
.brand{display:flex;align-items:center;gap:12px;padding:20px 28px;border-bottom:1px solid var(--line);font-weight:750;letter-spacing:-.025em}
.mark{display:grid;place-items:center;width:32px;height:32px;background:var(--button);color:white;clip-path:polygon(50% 0,94% 18%,88% 68%,50% 100%,12% 68%,6% 18%);font-weight:800}
.content{padding:28px}
h1{font-size:clamp(1.5rem,5vw,1.95rem);letter-spacing:-.045em;line-height:1.15;margin:0 0 12px}
p{color:var(--muted);margin:0 0 20px}
.code{display:grid;place-items:center;min-height:85px;border:1px solid var(--line);border-radius:12px;background:#f5f7fa;margin:0 0 20px}
.code img{display:block;max-width:100%;height:auto}
label{display:block;font-size:.9rem;font-weight:650;margin-bottom:6px}
input,button,.return{font:inherit;width:100%;min-height:48px;border-radius:10px}
input{background:var(--card);color:var(--ink);border:1px solid var(--line);padding:9px 12px;letter-spacing:.16em}
button,.return{display:grid;place-items:center;border:0;background:var(--button);color:#fff;font-weight:700;cursor:pointer;margin-top:16px;text-decoration:none}
button:hover,.return:hover{background:#c91520}
input:focus-visible,button:focus-visible,.return:focus-visible{outline:3px solid var(--red);outline-offset:3px}
.error{border:1px solid var(--line);border-radius:10px;background:var(--soft);color:var(--red);padding:10px 12px;font-size:.9rem}
.checking{display:flex;align-items:center;gap:12px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--soft);margin-bottom:16px}
.spinner{width:20px;height:20px;flex:none;border:2px solid var(--line);border-top-color:var(--red);border-radius:50%;animation:spin 1s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.spinner{animation:none}}
.fallback{color:var(--red);font-size:.9rem;text-underline-offset:3px}
footer{border-top:1px solid var(--line);padding:14px 28px;color:var(--muted);font-size:.8rem}
@media(prefers-color-scheme:dark){:root{--bg:#191316;--card:#241b20;--ink:#fff0f2;--muted:#dbbec3;--line:#54383e;--soft:#381e25;--red:#ff9ba1}main{box-shadow:none}}
@media(max-width:400px){body{padding:14px}.brand,.content,footer{padding-inline:20px}}
`

var challengePage = template.Must(template.New("challenge").Parse(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Verify your browser | Spiderwall</title>
<style>` + challengeCSS + `</style></head>
<body><main>
<div class="brand"><span class="mark" aria-hidden="true">S</span>Spiderwall</div>
<div class="content">
<h1>Verify your browser</h1>
{{if .Message}}<p class="error" role="alert">{{.Message}}</p>{{end}}
{{if .Token}}
<p>Enter the six digits to continue to the site.</p>
<div class="code"><img alt="Six-digit verification image" width="240" height="65" src="{{.Image}}"></div>
<form action="/_spiderwall/challenge/verify" method="post">
<input type="hidden" name="token" value="{{.Token}}">
<label for="answer">Verification code</label>
<input id="answer" name="answer" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" maxlength="6" required>
<button type="submit">Verify and continue</button>
</form>
{{else}}<a class="return" href="/">Return to the site</a>{{end}}
</div>
<footer>Protected by Spiderwall</footer>
</main></body></html>`))

var challengeCSP = func() string {
	hash := sha256.Sum256([]byte(challengeCSS))
	return "default-src 'none'; style-src 'sha256-" + base64.StdEncoding.EncodeToString(hash[:]) +
		"'; img-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
}()

func renderChallenge(w http.ResponseWriter, status int, token, code string) {
	renderChallengeMessage(w, status, token, code, "")
}

func renderChallengeMessage(w http.ResponseWriter, status int, token, code, message string) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Content-Security-Policy", challengeCSP)
	w.Header().Set("Referrer-Policy", "no-referrer")
	w.WriteHeader(status)
	data := struct {
		Token, Message string
		Image          template.URL
	}{Token: token, Message: message}
	if token != "" {
		data.Image = template.URL("data:image/png;base64," + challengeImage(code))
	}
	_ = challengePage.Execute(w, data)
}
