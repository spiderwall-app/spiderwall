# Spiderwall developer guide

Spiderwall runs the React dashboard, management API, and protected-domain reverse proxy in one Go process. PostgreSQL stores configuration and security records. Redis tracks request counters, temporary IP blocks, and challenge state. A private ClamAV service scans uploads when the domain policy requires it.

## Repository map

| Path | Responsibility |
| --- | --- |
| `docker-compose.yml` | Defines the Go app, PostgreSQL, Redis, ClamAV, and the local demo origin |
| `go-app/cmd/spiderwall/` | Go application entry point |
| `go-app/internal/gateway/` | Host routing, firewall policies, buffering and replay, reverse proxy, local bot challenges, GeoIP, and ClamAV integration |
| `go-app/internal/api/` | Dashboard authentication, accounts, domains, security configuration, analytics, records, and model management |
| `go-app/internal/modsecurity/` | Native ModSecurity connector, transaction lifecycle, and rule ID reporting |
| `go-app/modsecurity/modsecurity.conf` | Request and response inspection settings and packaged OWASP CRS includes |
| `go-app/internal/rules/` | Compilation of dashboard rule patterns using Go regular expressions |
| `go-app/internal/records/` | Shared reputation logic used by the gateway and API |
| `go-app/internal/predictor/` | Native Go inference, bundled model versions, and parity fixtures |
| `go-app/tools/` | Local Python training, artifact export, and trainer dependencies |
| `frontend-service/` | React, TypeScript, and Vite dashboard source |
| `data/` | Starting training datasets, legacy avatars, and optional local GeoIP overrides |
| `infrastructure/postgres/schema.sql` | SQL bootstrap for a fresh Compose database volume |
| `waf_db2.dump` | Optional local PostgreSQL 16 archive containing schema and data |
| `vulnerable-test-site/` | Intentionally vulnerable local demo origin |

## Request flow

1. Port 80 routes the configured dashboard host to React and the Go API. Other hostnames are matched to active domains in PostgreSQL.
2. The gateway checks IP blocks and the domain’s method, URL size, browser origin, GeoIP, and rate-limit policies.
3. The gateway buffers requests within the configured limit. Upload policy can validate multipart structure and ask ClamAV to scan file contents. ModSecurity evaluates request headers and body.
4. Spiderwall applies custom rules, built-in heuristics, optional model inference on challenges, and local bot detection. Requests that pass are sent to the configured origin. The gateway replays the inspected body with fresh HTTP framing.
5. ModSecurity inspects response headers and supported uncompressed response bodies with a known length up to 1 MiB. The gateway records traffic and security events in PostgreSQL. Streaming response bodies and WebSocket frames remain outside response-body inspection.

## Docker prerequisites

Use Docker with the Compose plugin and an account authorized to access the Docker daemon. Port 80, port 8000, and local port 4000 must be available. The build needs access to package registries and the DB-IP snapshot download. ClamAV downloads its signatures on first startup and can take time to become ready.

Run commands from the copied project.

```bash
cd /home/hanzala/Projects/final-project/spiderwall
docker compose version
docker info
```

Put `JWT_SECRET_KEY=<random secret>` in the private `.env` file. Keep an existing deployment key to preserve its sessions. For the protected demo, also set `PRIVATE_ORIGIN_HOSTS=vulnerable-site`. If an allowlist is already present, add `vulnerable-site` to its comma-separated entries. Compose supplies development defaults for PostgreSQL and Redis. Keep the demo local and change those credentials before deploying elsewhere.

## Restore the PostgreSQL dump into Compose

Use a separate database called `spiderwall_demo`. This preserves the default `waf_db2` database and its existing records. The PostgreSQL container runs `pg_restore`, so the host does not need PostgreSQL client tools.

```bash
docker compose up -d postgres
docker compose exec -T postgres pg_isready -U postgres -d waf_db2
```

Wait for PostgreSQL to accept connections, then create the destination and restore the archive. The input redirection reads `waf_db2.dump` from the host and streams it into the container. The single transaction rolls back archive changes on restore failure.

```bash
docker compose exec -T postgres createdb -U postgres spiderwall_demo
docker compose exec -T postgres pg_restore -U postgres -d spiderwall_demo \
  --no-owner --no-privileges --exit-on-error --single-transaction < waf_db2.dump
```

Confirm the restored records before choosing that database for the app.

```bash
docker compose exec -T postgres psql -U postgres -d spiderwall_demo \
  -v ON_ERROR_STOP=1 \
  -c 'SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM domains) AS domains, (SELECT count(*) FROM logs) AS logs;'
```

Set `SPIDERWALL_DB_NAME=spiderwall_demo` in `.env`. The proxy reads this setting on subsequent Compose starts and recreations. The PostgreSQL service keeps `waf_db2` as its automatically initialized database.

```bash
docker compose up -d --build
docker compose ps
docker compose logs --tail=80 proxy postgres clamav
```

If `createdb` reports that the destination already exists, verify that database or pick a new name for another restore. A full archive contains table definitions, so restoring it into an already initialized schema creates conflicts. The restore above does not seed passwords. Use credentials you already know for a restored account, or register a development account through the dashboard.

### Fresh database without the dump

Leave `SPIDERWALL_DB_NAME` unset and start Compose. PostgreSQL runs the schema file only when it initializes an empty data volume. Register the first account through the dashboard. To make that account a local development administrator, connect to the selected database and update only its exact email address.

```bash
docker compose exec postgres psql -U postgres -d waf_db2
```

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'your-registered-email@example.com';
```

In the restored demo, use `-d spiderwall_demo` instead. Sign in as the account you updated. The dashboard uses administrator access for global analytics, management of other accounts, rules, and model management.

## Open the firewall and demo

Add the configured dashboard hostname and protected demo hostname to the Docker host’s hosts file. The default dashboard hostname is `spiderwall.test`.

```text
127.0.0.1 spiderwall.test app.test
```

1. Open the dashboard at `http://spiderwall.test`. Port 8000 is an additional Go API listener.
2. Create or update the active domain `app.test` with origin `http://vulnerable-site:4000`. A restored domain can point at an origin from a different machine and may need updating. Non-administrators can edit their own domains. Administrators can access all domains.
3. Open `http://app.test` and submit the demo form with ordinary input. Use the same hostname for the page and form submission so the browser origin policy accepts it.
4. Check **Domain Logs** in the dashboard for the method, status, and firewall decision. Open `http://127.0.0.1:4000` for the direct local fixture. Requests to that direct port bypass Spiderwall.

## Key configuration

| Setting | Effect |
| --- | --- |
| `DASHBOARD_HOST` | Hostname reserved for the dashboard on port 80 |
| `SPIDERWALL_DB_NAME` | Database used by the Go service |
| `JWT_SECRET_KEY` | Access and refresh token signing key |
| `PRIVATE_ORIGIN_HOSTS` | Exact private origin hostnames or addresses approved by the operator |
| `TRUSTED_PROXY_HOST` | Optional trusted front proxy. It must overwrite client IP and scheme headers |
| `MODSEC_MODE` | `enforce` blocks on ModSecurity decisions. `detect` logs rule IDs. `off` disables ModSecurity. Spiderwall policies still run |
| `GEOIP_DATABASE_MONTH` | Published DB-IP Country Lite build snapshot in `YYYY-MM` format. Rebuild to change it |
| `GEOIP_COUNTRY_CSV` | Optional container path to a `network,country` override CSV under `/srv/policy-data` |
| `SMTP_ADDR`, `SMTP_FROM`, `SMTP_USERNAME`, `SMTP_PASSWORD` | Optional password reset mail settings. The SMTP endpoint must support STARTTLS |
| `FRONTEND_URL` | Public base URL used in password reset emails |

The dashboard’s domain policy also controls allowed methods, maximum body and URL sizes, browser origin checks, upload scanning, bot challenges, GeoIP lists, rate limits, and detection thresholds. Explicit route limits take precedence over the per-domain fallback. The built-in bot challenge is local and evaluates automation signatures and browser metadata. GeoIP lookups use local data. ClamAV scans multipart and raw uploads. Application-specific JSON file encodings need decoding and scanning in the application.

## Developer workflow

Build changes to the Go app, React UI, ModSecurity config, or trainer into the proxy image. Compose resolves configuration from `.env` on each invocation.

```bash
docker compose up -d --build proxy
docker compose logs -f proxy
```

Run Go checks from the module directory. The default tests do not require the native ModSecurity dependency. For native testing, install the matching libModSecurity headers and runtime for your development environment and load a configuration whose includes resolve to your installed CRS files.

```bash
cd go-app
go test ./...
go vet ./...
CGO_ENABLED=1 MODSEC_TEST_CONFIG=/path/to/modsecurity.conf go test -tags modsecurity ./...
```

In production Compose, Go and React are built in separate build stages and combined in the proxy image. The runtime also has Python for scikit-learn and XGBoost training. Go handles model activation and inference. Retraining creates an inactive version and persists its artifacts. An administrator activates it after reviewing the metrics. Python does not run as a network service.

For dashboard-only development, run `npm ci --legacy-peer-deps` from `frontend-service/` and use `npm run dev`. Set the Vite API URL to an accessible Go endpoint. For authenticated end-to-end checks, use the same-origin dashboard served by Compose.

## Operational checks

| Symptom | Where to look |
| --- | --- |
| Docker socket permission error | Check `docker info` and the active Docker context. Use an account or terminal authorized for the daemon |
| Unknown domain | Verify the browser hostname and that its domain is active |
| 405 on PUT, PATCH, or DELETE | Check the domain method allowlist and whether the origin implements that method |
| 403 on a form submission | Check same-origin policy, ModSecurity rule IDs, and the firewall decision in Domain Logs |
| 429 | Check the route-specific or default per-IP rate limit |
| 502 | Check the origin hostname, container port, reachability, and private origin allowlist |
| 503 on an upload | Check ClamAV startup and signature loading with `docker compose logs clamav` |
| Restored rows are absent | Confirm `.env` points the proxy to the restored database and recreate the proxy if needed |
| Relations are missing on an old volume | Initialization scripts run only on a fresh volume. Check the selected database and its schema |

`docker compose down` stops the containers and retains named volumes. PostgreSQL data, trained models, avatars, and ClamAV signatures use named volumes. The development dump only restores PostgreSQL. Back up the model and avatar volumes separately if you need to move them.

## Run the local domain demo

Docker gives each container its own loopback address. The test site's Compose name is `vulnerable-site`, and its internal port is 4000.

For an existing `app.test` domain pointing to `http://127.0.0.1:4000`, start the demo override from `spiderwall/`. It maps that exact domain's loopback origin on port 4000 to the fixture. Set `DEMO_LOOPBACK_DOMAIN` to a different exact `.test` hostname if needed.

```sh
docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build
curl --resolve app.test:80:127.0.0.1 http://app.test/
```

For a direct Compose service origin, use `http://vulnerable-site:4000` in **Origin settings** and include `vulnerable-site` in `PRIVATE_ORIGIN_HOSTS`. Add `127.0.0.1 app.test` to your development machine's hosts file to open it in a browser. The address in browser DNS points to Spiderwall. The origin URL tells Spiderwall where to forward the request.

## Connect a public domain

Publish the hostname’s A or AAAA record with Spiderwall’s public address at your DNS provider. Configure the application server’s URL under **Origin settings** in Spiderwall.

## Install on a VPS without a dashboard domain

After running `./install.sh`, register your account through the dashboard and open PostgreSQL using the installer’s project and environment:

```bash
sw() {
  docker compose --project-name spiderwall-vps --env-file .env.vps \
    -f docker-compose.yml -f docker-compose.production.yml -f docker-compose.vps.yml "$@"
}
sw exec postgres psql -U postgres -d waf_db2
```

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'your-registered-email@example.com';
```

Sign out and back in. Use `sw ps` for service status, `sw logs --tail=100 proxy` for gateway logs, and `sw exec proxy curl -fsS http://127.0.0.1:9100/readyz` for readiness.

To add HTTPS for the protected websites, first add each hostname to the dashboard and set its public DNS record to the VPS. Set `ACME_HOSTS` to the comma-separated list of website hostnames and `ACME_ACCEPT_TOS=yes` in `.env.vps` after reviewing the CA terms. You can set `HTTPS_REDIRECT_HOSTS` to the same list. Allow TCP ports 80 and 443, then add the ACME overlay after the VPS overlay:

```bash
sw -f docker-compose.acme.yml up -d --no-build
```

Use the ACME overlay on subsequent Compose updates for that deployment, or run `./install.sh --acme` to rebuild and update it. Keep the dashboard `FRONTEND_URL` set to its admin address.

## Deploy the dashboard to a cloud host

Use the production Compose override on a host that can accept inbound web traffic. It serves the frontend and API on the same origin, disables the separate API listener, and places the vulnerable fixture behind an inactive demo profile. The Poppins fonts and Spiderwall logo are bundled with the frontend.

Set `DASHBOARD_HOST`, `FRONTEND_URL` (the public HTTPS URL), `JWT_SECRET_KEY`, `SPIDERWALL_DB_PASSWORD`, and `SPIDERWALL_REDIS_PASSWORD` in the private environment. For an existing PostgreSQL volume, coordinate the database role's password rotation separately. PostgreSQL's initialization environment applies only to a fresh volume. If migrating an existing deployment, stop its demo container and check that the old host port publications have been removed.

For direct HTTPS with automatic certificates, set `ACME_HOSTS` and `ACME_ACCEPT_TOS=yes` after reviewing the CA terms, then run:

```sh
docker compose -f docker-compose.yml -f docker-compose.production.yml -f docker-compose.acme.yml up -d --build --remove-orphans
```

For a platform load balancer that terminates HTTPS, run the production overlay and set `TRUSTED_PROXY_HOST` to the load balancer's trusted hostname. Configure it to overwrite `X-Real-IP` and `X-Forwarded-Proto`. Apply HTTP-to-HTTPS redirects at the load balancer in that setup.
