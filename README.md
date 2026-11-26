# Spiderwall

[Developer guide and PostgreSQL restore instructions](DEVELOPER_GUIDE.md)  
[Local domain demo and cloud deployment](DEVELOPER_GUIDE.md#run-the-local-domain-demo)

The Go service in `go-app/` receives HTTP traffic on port 80. It applies the WAF to protected domains, serves the built React dashboard, and serves the dashboard API and avatar uploads. The WAF calls Go functions directly for prediction, challenges, IP reputation, threat records, and incidents. Protected requests use PostgreSQL and Redis. PostgreSQL stores the existing domain, rule, and log data. Redis stores rate counters and challenge state.

## How Spiderwall works

```mermaid
flowchart LR
    Client["Browser or API client"] --> Gateway["Spiderwall Go gateway"]
    Gateway --> Checks["Site policy, ModSecurity + OWASP CRS, and risk checks"]
    Checks -->|Allow| Origin["Origin application"]
    Origin -->|Response| Gateway
    Checks -->|Challenge or block| Client
    Gateway -->|Response| Client
    Gateway <-->|Policies and decision traces| Postgres[("PostgreSQL")]
    Gateway <-->|Counters and challenge state| Redis[("Redis")]
    Gateway -->|Scan uploads when configured| ClamAV["ClamAV"]
    Dashboard["Operator dashboard"] -->|Configuration and logs| Gateway
```

### 16-second walkthrough

This illustrated walkthrough follows a request through policy checks, forwarding, and the operator’s decision trace.

![Animated walkthrough of the browser request, gateway checks, origin forwarding, and dashboard decision trace](docs/media/request-walkthrough.gif)

[Download the MP4 walkthrough](docs/media/request-walkthrough.mp4) · [Run the local demo](DEVELOPER_GUIDE.md#run-the-local-domain-demo)

## Run the copied stack

Run these commands from this directory. Stop any other copy of Spiderwall first if it uses the same host ports. Put `JWT_SECRET_KEY=<random secret>` in a private `.env` file. If you already have a deployment key, keep its value to preserve existing sessions.

```sh
docker compose up -d --build --remove-orphans
```

PostgreSQL applies `infrastructure/postgres/schema.sql` automatically when it initializes a new Compose data volume. On an existing volume, PostgreSQL uses the database already there. If you have a local PostgreSQL archive named `waf_db2.dump`, you can restore it into a separate, empty database. The repository includes the schema for a fresh demo.

```sh
docker compose exec -T postgres createdb -U postgres spiderwall_demo
docker compose exec -T postgres pg_restore -U postgres -d spiderwall_demo --no-owner --no-privileges --exit-on-error --single-transaction < waf_db2.dump
SPIDERWALL_DB_NAME=spiderwall_demo docker compose up -d proxy
# Persist SPIDERWALL_DB_NAME in .env for future starts.
```

Configure an active domain with a reachable origin and send requests to Go on port 80 using that domain. The dashboard defaults to `http://spiderwall.test`. Point the dashboard hostname at the Docker host, or set `DASHBOARD_HOST` before starting Compose. Port 8000 also serves the Go API. The test fixture is available directly at `http://127.0.0.1:4000` on the Docker host. To exercise the firewall, open the fixture through its registered protected hostname on port 80. Submit its form from that same hostname. The fixture’s `/test` route accepts POST.

## Go proxy behavior

- Rules and IP blocks are read from PostgreSQL on subsequent requests. Rule patterns use Go's RE2 syntax. The Go app returns 503 if an enabled pattern already in the database fails to compile.
- The gateway checks resolved origin addresses before dialing. Private and loopback origins require an exact operator-approved hostname or address in `PRIVATE_ORIGIN_HOSTS` (comma separated). For the local Compose fixture, set `PRIVATE_ORIGIN_HOSTS=vulnerable-site` and use `http://vulnerable-site:4000` as the origin.
- Rate-limit settings come from PostgreSQL and counters use Redis. Requests that exceed a limit return 429. Domain policy can disable rate limiting or set a per-IP, per-minute fallback when no explicit route limit matches.
- Automatic IP blocks last 30 minutes and stay scoped to the domain. An enforced inbound ModSecurity block adds the IP immediately and records threat intelligence and an incident. An explicit allow entry exempts the IP from the temporary block while requests still go through inspection. Explicit deny entries remain in PostgreSQL.
- Requests with bodies over 1 MiB return 413. Compressed request bodies return 415. Upstream redirects are returned to the client.
- The proxy uses the connection's client IP by default. If you run a trusted proxy in front of Go, set `TRUSTED_PROXY_HOST` to its hostname and configure it to overwrite the client IP and protocol headers.
- The gateway writes challenge sessions, successful challenge attempts, reputation, threat records, incidents, and request logs directly to the existing PostgreSQL tables. Dashboard pages read those records through Go. New request logs include a GeoIP country when the client address can be mapped. The legacy Node Redis log queue is outside this migration.

## Install on a VPS without a dashboard domain

On a Linux VPS with Docker Engine, Compose 2.24.4 or newer, and OpenSSL, clone this repository and run:

```bash
./install.sh
```

The installer generates deployment secrets in `.env.vps` and starts the `spiderwall-vps` Compose project. Run it again from the same directory to reuse the secrets and data. The website gateway uses port 80, and the separate dashboard listener defaults to port 8000 on the VPS loopback interface.

On your computer, open an SSH tunnel to the VPS and visit `http://127.0.0.1:8000`:

```bash
ssh -N -L 8000:127.0.0.1:8000 YOUR_USER@YOUR_VPS_IP
```

To use a different dashboard port, set `SPIDERWALL_ADMIN_PORT` when you first run the installer. To access it directly over a private network or VPN, set `SPIDERWALL_ADMIN_BIND` to the VPS address on that network. The dashboard listener uses HTTP, so use the SSH tunnel or an encrypted private network for sign-in.

Register your first dashboard account and promote that exact email using the [administrator setup in the developer guide](DEVELOPER_GUIDE.md#install-on-a-vps-without-a-dashboard-domain). Add each website under **Domains**, enter its origin URL, and point its existing DNS record to the VPS. Use the ACME overlay when you want HTTPS for those website hostnames.

## Terminal operations

Run `./spiderwallctl help` from the Spiderwall directory to see available commands. The default mode uses the local demo Compose override. On a fresh host, run `./spiderwallctl pull`, `./spiderwallctl build`, and `./spiderwallctl up`. Once images are available, `up` starts them without rebuilding or pulling.

```bash
./spiderwallctl check
./spiderwallctl status
./spiderwallctl logs --since=10m --follow
./spiderwallctl ready
./spiderwallctl metrics
./spiderwallctl --mode acme deploy
```

Use `--mode acme` for production with automatic certificates, `--mode https` for mounted certificates, or `--mode production` for HTTP behind a separate TLS terminator. Use `deploy` on an existing stack to rebuild and replace only the proxy with cached layers.

## Dashboard navigation

**Security Events** groups workspace alerts, notifications, and incidents. In a domain, it groups request logs, challenges, incidents, and rate-limit violations. **Client IPs** groups domain IP rules, temporary bans, and reputation. Open a reputation record to view its recorded geolocation. Administrators can access global threat intelligence through workspace **Client IPs**, shared rules through **Advanced rules**, and model management through **Models**.

Dashboard tables request one page from the Go API at a time. Filters and sorting apply across matching records, and CSV exports include the displayed page.

The domain dashboard shows the active XGBoost model and whether AI protection is enabled. **View request decisions** opens the logs, where each recorded decision trace can explain whether the model ran and what it returned.

## Domain security rules

Open **Domains → your domain → Security rules**. Add conditions on a request path, client IP or CIDR, and HTTP method. Conditions within a group use **AND**. Add another group to match either group using **OR**. Use **Move up** and **Move down** to set priority. The first enabled matching rule applies. **Is within path** includes the path and its descendants. Paths are matched case-sensitively after cleaning path segments.

Choose **Block**, **Challenge**, or **Continue with standard protection**. A custom block applies to the matching request. Existing IP rules, request policies, ModSecurity, and risk-based blocks still apply. The first write on an older database adds the rule storage column. The PostgreSQL role needs permission to alter the domains table for that migration.

## Production monitoring and capacity

The Go proxy serves `/livez`, `/readyz`, and Prometheus-format `/metrics` on the private monitoring listener. Compose defaults to `MONITOR_ADDR=127.0.0.1:9100` inside the proxy container. The production health check uses readiness, which verifies the PostgreSQL schema, Redis connectivity, and ClamAV when configured.

```sh
docker compose exec proxy curl -fsS http://127.0.0.1:9100/readyz
docker compose exec proxy curl -fsS http://127.0.0.1:9100/metrics
```

For a scraper on the private Docker network, set `MONITOR_ADDR=0.0.0.0:9100` and scrape `proxy:9100`. Keep the monitoring listener private. When using Compose overrides, use the same overrides for these commands.

`WAF_MAX_IN_FLIGHT` defaults to 256 protected requests per gateway process. Over-limit requests receive HTTP 503 with `Retry-After: 1` before the domain lookup. Set it to 0 to disable the gateway-wide limit. The existing per-IP limit still applies. Monitoring and dashboard traffic use separate handlers. The metrics include protected-request status classes, latency histograms, in-flight requests, overload rejections, dependency-stage timings, and PostgreSQL pool waits.

## Temporary bans

Open **Domains → your domain → Client IPs → Temporary bans** to see automatic Redis bans and their expiry in your local time. New bans include the rule reason. Use **Unblock** to clear one client. Saved IP rules and security history are preserved.

## Clear a domain’s Redis cache

Open **Domains → your domain → Policies → Domain cache**, choose **Clear domain cache**, and confirm. A domain owner or administrator can clear outstanding challenges, verification passes, rate-limit counters, and automatic temporary IP blocks. Dashboard sessions, saved IP rules, policies, and request history are preserved. Live traffic can create new cache entries during the reset.

## Under Attack Mode

Open **Domains → your domain → Policies**, toggle **Under Attack Mode**, and save. While enabled, otherwise-allowed requests require a valid verification pass. Existing rate limits and inspection still apply. The mode is off by default and switches on or off without restarting the gateway after deployment of this version.

Otherwise-allowed browser GET requests receive an automatic JavaScript check while Under Attack Mode is on. The check uses Web Crypto and completes automatically over HTTPS. Browsers without Web Crypto, including plain HTTP on a local `.test` domain, can use the image-code fallback. The browser pass satisfies Under Attack Mode. Risk-based and bot challenges still require an image pass. API and form submissions that need verification receive HTTP 403 with a challenge URL. Complete verification in a browser, then retry the original submission. The gateway does not replay submissions automatically. Challenge passes last 30 minutes and are bound to the domain, client address, and user agent.

On an existing database, the first policy write from the updated dashboard adds the mode column. The configured PostgreSQL role needs permission to alter the policy table for this one-time migration.

## Request log privacy and retention

The gateway stores request metadata, counts, and decision traces. It omits request bodies, query strings, cookies, and raw client header values from new request logs. Set `WAF_LOG_PATHS=false` if your URL paths may contain personal data or tokens. Paths are otherwise retained for domain analytics. IP addresses and country results remain available in the security log.

Set `WAF_LOG_RETENTION_DAYS=30` in the Compose environment to remove request logs older than 30 days. The default is `0`, which disables deletion. The worker runs at startup and every five minutes in small batches. The setting covers request logs and their decision traces. Incidents, audits, IP rules, and existing model files have their own lifecycles. Back up history you need before enabling deletion.

New training exports and datasets use HTTP methods and numeric detection features. The trainer ignores raw text columns in older datasets. Previously stored request data, training datasets, and model artifacts remain on disk until removed under your data policy.

## Request decision traces

Open **Domains → your domain → Logs**, then select a request. The decision trace shows the checks that influenced the outcome, including observed ModSecurity rule IDs, risk score thresholds, the XGBoost model and verdict when it ran, and reused challenge passes. Traces are recorded for new requests associated with a protected domain. The database role needs permission to add the nullable trace column on an existing database.

## ModSecurity and OWASP CRS

Protected traffic passes through domain and IP checks, request limits, ModSecurity with the packaged OWASP Core Rule Set (CRS), and Spiderwall’s custom scoring and challenge logic. ModSecurity runs in the Go gateway through its native library. Each forwarded request and origin response shares one engine transaction. The dashboard API and internal challenge pages are outside the protected-origin pipeline.

Compose defaults to `MODSEC_MODE=enforce`. Set `MODSEC_MODE=detect` to collect ModSecurity rule IDs while tuning new applications. Spiderwall’s own rules still apply in either mode. Use `MODSEC_MODE=off` to disable the native engine explicitly. Enabled modes require valid rules at startup. The image includes the Debian CRS package and loads `go-app/modsecurity/modsecurity.conf`.

The gateway inspects origin response headers and eligible uncompressed text, HTML, JSON, and XML bodies with a known length up to 1 MiB. Larger responses, streamed responses, and WebSocket frames do not receive response-body inspection. The connector emits rule IDs and phase information in process logs and stores blocked transactions with a ModSecurity reason. Its native audit log is disabled.

## Dashboard API migration

Go handles account registration, sign-in, sign-out, token refresh, session checks, password reset emails and completion, profile updates, avatars, two-factor enrollment and sign-in, and domain CRUD. Existing Django PBKDF2 password hashes and Simple JWT tokens work with Go. Two-factor sign-in requires the short-lived cookie issued after password validation. Domains are scoped to their owner or to an administrator. Domain writes and audit records commit together.

Set `SMTP_ADDR` (for example, your SMTP submission host and port), `SMTP_FROM`, and provider credentials in `SMTP_USERNAME` and `SMTP_PASSWORD` if required. Go uses SMTP with STARTTLS. Set `FRONTEND_URL` to the public dashboard base URL when it differs from the Compose default. Reset email delivery returns 503 if SMTP is unconfigured.

New avatars accept JPEG, PNG, and GIF up to 5 MiB and are stored in the Compose `avatars` volume. Go also serves existing account avatars from `data/legacy-avatars/`. Two-factor enrollment enables sign-in verification only after the user confirms their first authenticator code.

Go also serves the user and administrator management APIs. Only active administrators can create, update, or delete managed accounts. The route determines the account role. Account deletion applies the existing Django cascade rules within a PostgreSQL transaction, and Go blocks self-deletion and deactivation of the last active administrator.

Go serves the account dashboard, administrator analytics, per-domain reports, alerts, notifications, and audit history. Per-domain reports and alerts enforce domain ownership, global analytics requires an administrator, and notifications are scoped to their recipient. IP reputation reports sum stored request and event counters, and blocked-request charts count both current and legacy block actions.

Go serves WAF rule and group management, domain policy settings, rate limits, IP list management, GeoIP lookup, API keys, and internal service credentials. The WAF applies policy challenge and block thresholds, AI and rate-limit switches, and switches for built-in SQL and XSS heuristics. Explicit WAF rules continue to run. Domains without a policy retain the default thresholds of 50 and 75. Only explicit malicious model labels can promote a challenge to a block. Domain policies also enforce method allowlists, body and URL size limits, same-origin browser writes, multipart upload checks, and country allow and deny lists. Unknown locations are denied when the allowlist is nonempty. GeoIP decisions use explicit PostgreSQL records first. For coverage of IP ranges, place a `network,country` CSV in `data/geoip-countries.csv` and set `GEOIP_COUNTRY_CSV=/srv/policy-data/geoip-countries.csv` in Compose. Each row uses an IPv4 or IPv6 CIDR and a two-letter country code. The most specific matching override range wins. The image also ships with the DB-IP Country Lite IPv4 and IPv6 database for offline lookups. Set the build argument `GEOIP_DATABASE_MONTH` to a newer published month and rebuild to update the snapshot. [IP Geolocation by DB-IP](https://db-ip.com) Country aliases use the ISO 3166 identifiers distributed by the Debian iso-codes package. Upload protection rejects malformed multipart requests and selected active or executable formats. ClamAV scans multipart parts and raw body uploads before forwarding. Ordinary JSON and URL-encoded forms are inspected by the WAF. Files encoded inside application-specific JSON require scanning after decoding. Uploads return 503 if scanning is required and ClamAV is unavailable, including while the first signature download completes. ClamAV runs on the internal Compose network and downloads signature updates. File contents stay within the stack. GeoIP lookup uses existing records and returns 404 when there is no matching record.

Go serves request logs, incidents, challenge sessions and attempts, IP reputation, threat intelligence, and rate-limit violations. It enforces domain ownership for domain records and administrator access for global threat writes. The WAF writes new rate-limit violations directly to PostgreSQL. Any historical events still queued in the old Redis stream remain in Redis.

The old Django challenge creation and verification endpoints and the old HTTP log-ingestion endpoint have been retired. Protected domains use the Go challenge flow and the Go gateway writes request logs directly. Challenges use a locally generated six-digit image. Go binds the session and proof cookie to the domain, client IP, and user agent, and limits both challenge issuance and verification attempts. Bot policy challenges known automation signatures and inconsistent browser navigation headers. The image challenge can be solved by sufficiently capable automation.

## Go application layout

- `go-app/cmd/spiderwall/` starts the application.
- `go-app/internal/gateway/` handles HTTP routing, the WAF, and reverse proxying.
- `go-app/internal/predictor/` runs the exported XGBoost models. It includes model versions 1 through 4 and parity tests against Python.
- `go-app/tools/export_models.py` converts trusted Python model files into Go-readable artifacts for inference.

## Model management

Administrators can list and activate model versions and start retraining from the existing dashboard. Go reads the training logs from PostgreSQL and runs the scikit-learn and XGBoost fitting step as a local Python subprocess. The Go container includes that runtime. Retraining needs no Django process or network API and publishes the new model and dataset to the `trained_models` volume. The previous active model keeps serving traffic until an administrator activates the new version. Go validates each artifact before publication and activation.

The four bundled artifacts and the legacy `go_models` volume remain available for inference. Place any local starting datasets in `data/training-datasets/` before retraining. The WAF reads the active version from PostgreSQL when a request needs prediction. An unavailable model retains the challenge and logs the error.

Run Go checks with `cd go-app && go test ./...`.
