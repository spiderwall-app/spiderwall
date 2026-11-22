# BunkerWeb comparison

This compares BunkerWeb’s documented security features with Spiderwall’s Go gateway. Spiderwall implements the additions inside its existing proxy and uses its existing Redis and PostgreSQL services. [BunkerWeb repository](https://github.com/bunkerity/bunkerweb) · [BunkerWeb feature reference](https://docs.bunkerweb.io/latest/features/)

| Area | Spiderwall |
| --- | --- |
| WAF | Already runs ModSecurity with OWASP CRS, custom rules, and bounded inspection of eligible origin responses. |
| Client controls | Already supports domain IP allow and deny entries, GeoIP policy, Redis request-rate limits, local bot challenges, and temporary blocks from custom rule verdicts. |
| Upload inspection | Already supports upload policy and local ClamAV scanning. |
| TLS and HTTP/3 | Go serves TLS 1.2 or later with manual certificates or automatic ACME certificates. Optional HTTP/3 uses the same handler over UDP. |
| Response headers and cookies | Added per-site header and cookie policies on top of protected-origin response hardening. The gateway removes `Server` and `X-Powered-By`, adds `nosniff`, supplies a default referrer policy, and can supply HSTS on HTTPS. Origin CSP, framing policy, and existing referrer and HSTS policies are preserved. |
| Concurrency | Added an in-flight request cap per client IP and protected domain, including HTTP/2 streams and proxied upgrades. The cap is local to each gateway process and replies with HTTP 429 when reached. |
| External IP reputation | Optional HTTPS feeds supply IPv4 and IPv6 blocklists. Explicit domain IP rules retain priority. |
| Automatic IP blocks | An enforced inbound ModSecurity block immediately applies Spiderwall’s 30-minute domain-scoped IP block and records threat intelligence and an incident. Explicit IP policy retains priority. |

## Settings

Set these in `.env` for Compose or in the Go process environment.

| Variable | Default | Effect |
| --- | --- | --- |
| `WAF_MAX_CONCURRENT_REQUESTS` | `32` | Maximum simultaneous requests for one IP on one protected domain per gateway process. Set to `0` to disable. |
| `WAF_HSTS_MAX_AGE` | `0` | Default HSTS lifetime in seconds for protected HTTPS origin responses. Enable after verifying HTTPS for every protected host served by this gateway. |

If another proxy terminates TLS, configure `TRUSTED_PROXY_HOST` and have that proxy overwrite `X-Real-IP` and `X-Forwarded-Proto`. Otherwise the concurrency cap and automatic ban use the immediate peer address.

## Serve HTTPS with Docker Compose

Place `fullchain.pem` and `privkey.pem` in `spiderwall/keys/`, or set `SPIDERWALL_TLS_DIR` to a dedicated directory. The proxy runs as UID/GID `65534:65534` and needs read access to those two files. Restrict key access to the operator and the proxy runtime. Use a certificate whose SANs cover the protected hostnames and the dashboard hostname you intend to serve over HTTPS. The override publishes host port 443 and mounts the certificate directory read-only.

```sh
docker compose -f docker-compose.yml -f docker-compose.https.yml up -d --build
curl --resolve app.example.com:443:203.0.113.10 https://app.example.com/
```

Substitute your registered hostname and the WAF address before running the check. Certificate files are loaded at startup. After renewing them, restart the proxy with the same Compose files. HTTP on port 80 remains available. For a standalone Go process, set `HTTPS_PORT`, `TLS_CERT_FILE`, and `TLS_KEY_FILE` together.

## Automatic certificates and HTTPS redirects

Choose one TLS override. The ACME override obtains and renews certificates on demand using Let's Encrypt and stores the account key and certificates in the persistent `acme_certificates` volume. Set `ACME_HOSTS` to the exact public DNS names, `ACME_ACCEPT_TOS=yes` after reviewing the CA terms, and optionally `ACME_EMAIL`. Point the names' A and any AAAA records to Spiderwall and make public TCP 80 and 443 reachable. Register protected sites in Spiderwall as usual. Add the dashboard host to `ACME_HOSTS` if its hostname should also use this listener. Keep the ACME volume across deployments.

```sh
docker compose -f docker-compose.yml -f docker-compose.acme.yml up -d --build
```

Set `HTTPS_REDIRECT_HOSTS=app.example.com,dashboard.example.com` to send HTTP clients for those exact names a 308 response. The redirect preserves the method, path, and query. ACME's HTTP validation runs before the redirect. Use only hosts covered by your certificate configuration. `HTTPS_PUBLIC_PORT` defaults to 443 for standalone Go deployments and describes the externally reachable port, independent of `HTTPS_PORT`.

## HTTP/3

Add `-f docker-compose.http3.yml` after either TLS override. Allow inbound UDP 443 alongside TCP 443. The TCP TLS listener advertises HTTP/3 using `Alt-Svc`. The gateway serves HTTP/3 with the same TLS certificate configuration and WAF handler and leaves QUIC early data disabled.

```sh
docker compose -f docker-compose.yml -f docker-compose.acme.yml -f docker-compose.http3.yml up -d --build
```

## IP reputation feeds

Set `WAF_IP_FEEDS` to a comma-separated list of up to eight operator-approved HTTPS URLs. Feeds accept one IPv4 address, IPv6 address, or CIDR per line, with optional `#` comments. Spiderwall loads them in the background at startup and every 15 minutes. Each feed is limited to 4 MiB. When refresh fails, Spiderwall keeps the last good copy for that process. A feed that has never loaded contributes no entries. Matches on protected domains return HTTP 403 and log `IP_REPUTATION_FEED`. Explicit domain deny rules and allow rules take precedence.

## Per-site headers and cookies

Save a JSON file such as `data/site-response.json`. Set `WAF_SITE_RESPONSE_FILE=/srv/policy-data/site-response.json` and restart the proxy. Policies apply to origin responses for exact lowercase protected hostnames.

```json
{
  "app.example.com": {
    "headers": {
      "Content-Security-Policy-Report-Only": "default-src 'self'",
      "Referrer-Policy": "no-referrer"
    },
    "cookies": {
      "session": {"secure": true, "http_only": true, "same_site": "Lax"}
    }
  }
}
```

Header overrides support CSP, CSP Report-Only, Permissions-Policy, Referrer-Policy, X-Frame-Options, HSTS, and Cross-Origin Opener, Embedder, and Resource policies. HSTS and automatic `Secure` cookie attributes apply on HTTPS. Cookie rules match exact cookie names and preserve other attributes such as Path, Domain, and expiry. Supported SameSite values are `Lax`, `Strict`, and `None`. `None` requires `secure: true` and applies on HTTPS only.

BunkerWeb also offers DNS-based blocklists and platform-specific deployment integrations. Spiderwall's external reputation feature uses HTTPS feeds, and these deployment instructions use Docker Compose. [BunkerWeb feature reference](https://docs.bunkerweb.io/latest/features/)
