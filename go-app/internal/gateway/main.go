package gateway

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/http/httputil"
	"net/netip"
	"net/url"
	"os"
	"os/signal"
	"strconv"
	"strings"
	"syscall"
	"time"

	_ "github.com/lib/pq"
	"github.com/quic-go/quic-go"
	"github.com/quic-go/quic-go/http3"
	"github.com/redis/go-redis/v9"

	"spiderwall/app/internal/api"
	"spiderwall/app/internal/modsecurity"
	wafrules "spiderwall/app/internal/rules"
)

type app struct {
	db            *sql.DB
	redis         *redis.Client
	trustedProxy  string
	origin        *http.Transport
	scanner       string
	geoDB         *countryDatabase
	countries     countryNetworks
	modsec        modsecurity.Engine
	modsecMode    string
	protection    *edgeProtection
	siteResponses map[string]siteResponsePolicy
	ipFeeds       *reputationFeeds
	demoDomain    string
	traceSchema   decisionTraceSchema
	logPaths      bool
	maxInFlight   int64
	metrics       gatewayMetrics
}

type domain struct {
	ID     int64
	Origin string
}

func env(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func Run() {
	protection, err := loadEdgeProtection()
	if err != nil {
		log.Fatal(err)
	}
	tlsPort, tlsConfig, acmeManager, err := configurePublicTLS()
	if err != nil {
		log.Fatal(err)
	}
	redirectHosts, err := exactHosts(os.Getenv("HTTPS_REDIRECT_HOSTS"))
	if err != nil {
		log.Fatal(err)
	}
	http3Enabled := env("HTTP3_ENABLED", "no")
	if http3Enabled != "yes" && http3Enabled != "no" {
		log.Fatal("HTTP3_ENABLED must be yes or no")
	}
	if tlsConfig == nil && (len(redirectHosts) != 0 || http3Enabled == "yes") {
		log.Fatal("HTTPS redirects and HTTP/3 require a configured TLS listener")
	}
	publicPort, err := strconv.ParseUint(env("HTTPS_PUBLIC_PORT", "443"), 10, 16)
	if err != nil || publicPort == 0 {
		log.Fatal("HTTPS_PUBLIC_PORT must be a valid TCP/UDP port")
	}
	siteResponses, err := loadSiteResponsePolicies(os.Getenv("WAF_SITE_RESPONSE_FILE"))
	if err != nil {
		log.Fatal(err)
	}
	ipFeeds, err := newReputationFeeds(os.Getenv("WAF_IP_FEEDS"))
	if err != nil {
		log.Fatal(err)
	}
	demoHosts, err := exactHosts(os.Getenv("DEMO_LOOPBACK_DOMAIN"))
	if err != nil {
		log.Fatal(err)
	}
	demoDomain := ""
	for host := range demoHosts {
		if len(demoHosts) != 1 || !strings.HasSuffix(host, ".test") {
			log.Fatal("DEMO_LOOPBACK_DOMAIN must be one .test hostname")
		}
		demoDomain = host
	}
	privateOrigins := os.Getenv("PRIVATE_ORIGIN_HOSTS")
	if demoDomain != "" {
		privateOrigins += ",vulnerable-site"
	}
	retentionDays, err := strconv.Atoi(env("WAF_LOG_RETENTION_DAYS", "0"))
	if err != nil || retentionDays < 0 || retentionDays > 3650 {
		log.Fatal("WAF_LOG_RETENTION_DAYS must be between 0 and 3650")
	}
	logPaths, err := strconv.ParseBool(env("WAF_LOG_PATHS", "true"))
	if err != nil {
		log.Fatal("WAF_LOG_PATHS must be true or false")
	}
	maxInFlight, err := strconv.ParseInt(env("WAF_MAX_IN_FLIGHT", "256"), 10, 32)
	if err != nil || maxInFlight < 0 {
		log.Fatal("WAF_MAX_IN_FLIGHT must be a non-negative integer")
	}
	dsn := &url.URL{Scheme: "postgres", Host: net.JoinHostPort(env("DB_HOST", "localhost"), env("DB_PORT", "5432")), Path: "/" + env("DB_NAME", "waf_db2"), User: url.UserPassword(env("DB_USER", "postgres"), os.Getenv("DB_PASSWORD"))}
	dsn.RawQuery = url.Values{"sslmode": {env("DB_SSLMODE", "require")}, "connect_timeout": {"3"}}.Encode()
	db, err := sql.Open("postgres", dsn.String())
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()
	db.SetMaxOpenConns(24)

	cache := redis.NewClient(&redis.Options{Addr: net.JoinHostPort(env("REDIS_HOST", "localhost"), env("REDIS_PORT", "6379")), Password: os.Getenv("REDIS_PASSWORD")})
	defer cache.Close()
	countries, err := loadCountryNetworks(os.Getenv("GEOIP_COUNTRY_CSV"))
	if err != nil {
		log.Fatal(err)
	}
	geoDB, err := openCountryDatabase(os.Getenv("GEOIP_COUNTRY_MMDB"))
	if err != nil {
		log.Fatal(err)
	}
	if geoDB != nil {
		defer geoDB.Close()
	}
	mode := env("MODSEC_MODE", "off")
	engine, err := modsecurity.Open(os.Getenv("MODSEC_CONFIG"), mode)
	if err != nil {
		log.Fatal(err)
	}
	if engine != nil {
		defer engine.Close()
		log.Printf("ModSecurity enabled in %s mode", mode)
	}
	a := &app{db: db, redis: cache, trustedProxy: os.Getenv("TRUSTED_PROXY_HOST"), origin: originTransport(privateOrigins), scanner: os.Getenv("CLAMD_ADDRESS"), geoDB: geoDB, countries: countries, modsec: engine, modsecMode: mode, protection: protection, siteResponses: siteResponses, ipFeeds: ipFeeds, demoDomain: demoDomain, logPaths: logPaths, maxInFlight: maxInFlight}
	dashboardAPI := api.New(db, env("JWT_SECRET_KEY", os.Getenv("DJANGO_SECRET_KEY")), a.clientIP, api.Options{
		AvatarDir: env("AVATAR_DIR", "./avatars"), LegacyAvatarDir: os.Getenv("LEGACY_AVATAR_DIR"), Redis: cache,
		SMTPAddr: os.Getenv("SMTP_ADDR"), SMTPUsername: os.Getenv("SMTP_USERNAME"), SMTPPassword: os.Getenv("SMTP_PASSWORD"),
		SMTPFrom: os.Getenv("SMTP_FROM"), FrontendURL: env("FRONTEND_URL", "http://"+env("DASHBOARD_HOST", "spiderwall.test")),
	}).Wrap(http.NotFoundHandler())
	dashboard := dashboardFiles(env("DASHBOARD_DIR", "../frontend-service/dist"))
	var handler http.Handler = a
	dashboardPort := os.Getenv("DASHBOARD_PORT")
	if dashboardPort == "" {
		handler = gateway(requestHost(env("DASHBOARD_HOST", "spiderwall.test")), a, dashboard, dashboardAPI)
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if retentionDays > 0 {
		go retainRequestLogs(ctx, db, retentionDays)
	}
	if ipFeeds != nil {
		go ipFeeds.run(ctx)
	}
	cleartext := handler
	if len(redirectHosts) != 0 {
		cleartext = redirectHTTPS(cleartext, redirectHosts, strconv.FormatUint(publicPort, 10), a.clientIP)
	}
	if acmeManager != nil {
		cleartext = acmeManager.HTTPHandler(cleartext)
	}
	servers := []*http.Server{newServer(env("PORT", "9000"), cleartext)}
	if addr := os.Getenv("MONITOR_ADDR"); addr != "" {
		monitor := newServer("0", a.monitoringHandler())
		monitor.Addr = addr
		servers = append(servers, monitor)
	}
	var quicServer *http3.Server
	if tlsConfig != nil {
		secureHandler := handler
		if http3Enabled == "yes" {
			packetConn, err := net.ListenPacket("udp", ":"+tlsPort)
			if err != nil {
				log.Fatal(err)
			}
			defer packetConn.Close()
			quicServer = &http3.Server{
				Addr: ":" + tlsPort, Port: int(publicPort), TLSConfig: tlsConfig.Clone(),
				QUICConfig:  &quic.Config{MaxIdleTimeout: 30 * time.Second},
				IdleTimeout: 60 * time.Second,
				Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
					_ = http.NewResponseController(w).SetReadDeadline(time.Now().Add(30 * time.Second))
					handler.ServeHTTP(w, r)
				}),
			}
			secureHandler = http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				_ = quicServer.SetQUICHeaders(w.Header())
				handler.ServeHTTP(w, r)
			})
			go func() {
				log.Printf("Spiderwall HTTP/3 listening on %s", packetConn.LocalAddr())
				if err := quicServer.Serve(packetConn); !errors.Is(err, http.ErrServerClosed) {
					log.Print(err)
					stop()
				}
			}()
		}
		server := newServer(tlsPort, secureHandler)
		server.TLSConfig = tlsConfig
		servers = append(servers, server)
	}
	if port := os.Getenv("API_PORT"); port != "" {
		servers = append(servers, newServer(port, dashboardAPI))
	}
	if dashboardPort != "" {
		servers = append(servers, newServer(dashboardPort, dashboardHandler(dashboard, dashboardAPI)))
	}
	for _, server := range servers {
		listener, err := net.Listen("tcp", server.Addr)
		if err != nil {
			log.Fatal(err)
		}
		go func() {
			log.Printf("Spiderwall Go proxy listening on %s", listener.Addr())
			var err error
			if server.TLSConfig != nil {
				err = server.ServeTLS(listener, "", "")
			} else {
				err = server.Serve(listener)
			}
			if !errors.Is(err, http.ErrServerClosed) {
				log.Print(err)
				stop()
			}
		}()
	}
	<-ctx.Done()
	shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if quicServer != nil {
		if err := quicServer.Shutdown(shutdown); err != nil {
			log.Print(err)
		}
	}
	for _, server := range servers {
		if err := server.Shutdown(shutdown); err != nil {
			log.Print(err)
		}
	}
}

func newServer(port string, handler http.Handler) *http.Server {
	return &http.Server{Addr: ":" + port, Handler: handler, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 30 * time.Second, IdleTimeout: 60 * time.Second}
}

func jsonResponse(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func (a *app) clientIP(r *http.Request) (string, string) {
	peer, _, _ := net.SplitHostPort(r.RemoteAddr)
	proto := "http"
	if r.TLS != nil {
		proto = "https"
	}
	if a.trustedProxy != "" && peer != "" {
		lookup, cancel := context.WithTimeout(r.Context(), time.Second)
		defer cancel()
		peers, _ := net.DefaultResolver.LookupHost(lookup, a.trustedProxy)
		for _, trusted := range peers {
			if trusted != peer {
				continue
			}
			if ip, err := netip.ParseAddr(r.Header.Get("X-Real-IP")); err == nil {
				peer = ip.Unmap().String()
			}
			if r.Header.Get("X-Forwarded-Proto") == "https" {
				proto = "https"
			}
			break
		}
	}
	if ip, err := netip.ParseAddr(peer); err == nil {
		return ip.Unmap().String(), proto
	}
	return "0.0.0.0", proto
}

func (a *app) ServeHTTP(out http.ResponseWriter, r *http.Request) {
	start := time.Now()
	ctx := r.Context()
	w := &responseLog{ResponseWriter: out}
	defer func() {
		a.metrics.request.observe(start)
		status := w.status
		if status == 0 {
			status = http.StatusOK
		}
		if class := status / 100; class > 0 && class < len(a.metrics.status) {
			a.metrics.status[class].Add(1)
		}
	}()
	active := a.metrics.active.Add(1)
	defer a.metrics.active.Add(-1)
	if a.maxInFlight > 0 && active > a.maxInFlight {
		a.metrics.overload.Add(1)
		w.Header().Set("Retry-After", "1")
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"error": "Gateway is at capacity"})
		return
	}
	host := requestHost(r.Host)
	dependencyStart := time.Now()
	d, settings, err := a.protectedDomain(ctx, host)
	a.metrics.policy.observe(dependencyStart)
	if errors.Is(err, sql.ErrNoRows) {
		jsonResponse(w, 403, map[string]string{"error": "Unknown domain"})
		return
	}
	if err != nil {
		unavailable(w, err)
		return
	}

	ip, proto := a.clientIP(r)
	result := decision{action: "error", reason: "WAF_ERROR"}
	content := r.URL.RawQuery
	var loggedCountry *string
	trace := decisionTrace{}
	release, allowed := a.protection.acquire(d.ID, ip)
	if allowed {
		defer release()
	}
	defer func() {
		logStart := time.Now()
		a.recordLog(r, w, d, ip, content, result, start, loggedCountry, trace)
		a.metrics.log.observe(logStart)
	}()
	if !allowed {
		result = decision{"rate_limit", "CONCURRENCY_LIMIT", 0}
		w.Header().Set("Retry-After", "1")
		jsonResponse(w, http.StatusTooManyRequests, map[string]any{"error": "Too many concurrent requests"})
		return
	}

	dependencyStart = time.Now()
	blockReason, err := a.ipBlockReason(ctx, d.ID, ip)
	a.metrics.ipPolicy.observe(dependencyStart)
	if err != nil {
		unavailable(w, err)
		return
	}
	if blockReason != "" {
		trace.add("client_ip", "block", blockReason)
		result = decision{"block", blockReason, 100}
		jsonResponse(w, 403, map[string]any{"blocked": true, "message": "Blocked (IP blacklist)", "reason": blockReason})
		return
	}
	if r.URL.Path == "/_spiderwall/challenge/verify" {
		result = decision{"challenge", "BOT_CHALLENGE", 0}
		a.verifyChallenge(w, r, d, ip, proto)
		if w.status == http.StatusOK || w.status == http.StatusSeeOther {
			trace.add("challenge", "verified", "")
		} else {
			trace.add("challenge", "verification_failed", "")
		}
		return
	}
	if r.URL.Path == "/_spiderwall/challenge" {
		result = decision{"challenge", "BOT_CHALLENGE", 0}
		a.showChallenge(w, r, d, ip)
		if w.status == http.StatusOK {
			trace.add("challenge", "displayed", "")
		} else {
			trace.add("challenge", "unavailable", "")
		}
		return
	}
	rejectPolicy := func(status int, reason, message string) {
		trace.add("request_policy", "block", reason)
		result = decision{"block", reason, 100}
		jsonResponse(w, status, map[string]any{"blocked": true, "reason": reason, "message": message})
	}
	if !settings.allowsMethod(r.Method) {
		rejectPolicy(405, "METHOD_POLICY", "Request method is disabled.")
		return
	}
	if len(r.URL.RequestURI()) > settings.maxURL {
		rejectPolicy(414, "URL_POLICY", "Request URL exceeds the configured limit.")
		return
	}
	if settings.csrf && !browserOriginAllowed(r, proto) {
		rejectPolicy(403, "CSRF_POLICY", "Cross-origin state-changing requests are disabled.")
		return
	}
	if settings.geo {
		country, err := a.lookupCountry(ctx, ip)
		loggedCountry = &country
		if err != nil {
			unavailable(w, err)
			return
		}
		if !countryAllowed(country, settings.countryAllow, settings.countryDeny) {
			rejectPolicy(403, "GEO_POLICY", "Client location is outside the configured policy.")
			return
		}
	}
	if settings.rate {
		dependencyStart = time.Now()
		limit, count, err := a.rateLimit(ctx, d.ID, ip, r.URL.Path, settings.requests)
		a.metrics.rateLimit.observe(dependencyStart)
		if err != nil {
			unavailable(w, err)
			return
		}
		if limit != nil && count > limit.requests {
			trace.add("rate_limit", "rate_limit", "RATE_LIMIT")
			result = decision{"rate_limit", "RATE_LIMIT", 100}
			w.Header().Set("Retry-After", fmt.Sprint(limit.seconds))
			jsonResponse(w, 429, map[string]any{"blocked": true, "message": "Rate limit exceeded", "count": count, "limit": limit.requests, "window": limit.seconds, "remaining": 0})
			return
		}
	}
	if !identityContentEncoding(r.Header) {
		result = decision{"block", "CONTENT_ENCODING_POLICY", 100}
		jsonResponse(w, 415, map[string]string{"error": "Unsupported request content encoding"})
		return
	}
	var requestBody []byte
	if r.Body != nil && r.Body != http.NoBody {
		body, err := io.ReadAll(http.MaxBytesReader(out, r.Body, settings.maxBody))
		_ = r.Body.Close()
		if err != nil {
			var tooLarge *http.MaxBytesError
			status := 400
			if errors.As(err, &tooLarge) {
				status = 413
			}
			result = decision{"block", "REQUEST_BODY_POLICY", 100}
			jsonResponse(w, status, map[string]string{"error": "Unable to read request body"})
			return
		}
		if settings.uploads {
			if err := inspectUploads(r.Header.Get("Content-Type"), body); err != nil {
				rejectPolicy(403, "UPLOAD_POLICY", "Upload rejected by the domain policy.")
				return
			}
			dependencyStart = time.Now()
			scanErr := scanRequestUpload(ctx, a.scanner, r.Header.Get("Content-Type"), body)
			a.metrics.uploadScan.observe(dependencyStart)
			if scanErr != nil {
				if errors.Is(scanErr, errMalware) {
					rejectPolicy(403, "MALWARE_UPLOAD", "Upload rejected by the malware scanner.")
				} else {
					unavailable(w, scanErr)
				}
				return
			}
		}
		requestBody = body
		if r.Method != http.MethodGet || len(body) > 0 {
			content = string(body)
		}
	}
	var modsecTx modsecurity.Transaction
	if a.modsec != nil {
		modsecTx, err = a.modsec.NewTransaction()
		if err != nil {
			unavailable(w, err)
			return
		}
		defer modsecTx.Close()
		dependencyStart = time.Now()
		verdict, err := modsecTx.Request(r, requestBody, ip)
		a.metrics.modsec.observe(dependencyStart)
		if err != nil {
			trace.add("modsecurity_request", "error", "")
			unavailable(w, err)
			return
		}
		a.logModSecurity(d.ID, "request", verdict)
		trace.modSecurity("modsecurity_request", verdict)
		if verdict.Blocked {
			result = decision{"block", "MODSECURITY_REQUEST", 100}
			a.recordBlock(ctx, d.ID, ip, result)
			jsonResponse(w, verdict.Status, map[string]any{"blocked": true, "reason": result.reason})
			return
		}
	}
	dependencyStart = time.Now()
	rules, err := a.rules(ctx)
	a.metrics.rules.observe(dependencyStart)
	if err != nil {
		unavailable(w, err)
		return
	}
	result = inspect(r, content, rules, settings)
	if result.action == "error" {
		unavailable(w, errors.New(result.reason))
		return
	}
	trace.recordScore(result, settings)
	switch {
	case !settings.ai:
		trace.add("xgboost", "skipped", "AI protection is disabled")
	case result.action != "challenge":
		trace.add("xgboost", "skipped", "Score is outside the challenge range")
	case a.isAttack(r, content, &trace):
		result.action = "block"
	}
	if matched := wafrules.MatchDomainRule(settings.customRules, r, ip); matched != nil && result.action != "block" {
		trace.add("domain_rule", matched.Action, matched.Name)
		switch matched.Action {
		case "block":
			result = decision{"block", "DOMAIN_RULE:" + matched.Name, 100}
		case "challenge":
			result = decision{"challenge", "DOMAIN_RULE:" + matched.Name, result.score}
		}
	}
	if result.action == "allow" && settings.underAttack {
		trace.add("under_attack_mode", "challenge", "")
		result = decision{"challenge", "UNDER_ATTACK_MODE", result.score}
	} else if result.action == "allow" && settings.bots && automatedClient(r) {
		trace.add("bot_policy", "challenge", "")
		result = decision{"challenge", "BOT_POLICY", settings.challenge}
	}
	switch result.action {
	case "block":
		if strings.HasPrefix(result.reason, "DOMAIN_RULE:") {
			a.recordReputation(ctx, d.ID, ip, "blocked")
		} else {
			a.recordBlock(ctx, d.ID, ip, result)
		}
		jsonResponse(w, 403, map[string]any{"blocked": true, "reason": result.reason})
		return
	case "challenge":
		passed, err := a.challengePassed(r, d, ip, result.reason == "UNDER_ATTACK_MODE")
		if err != nil {
			unavailable(w, err)
			return
		}
		if !passed {
			trace.add("challenge", "required", "")
			a.recordReputation(ctx, d.ID, ip, "challenge")
			a.createChallenge(w, r, d, ip, result.reason)
			return
		}
		trace.add("challenge", "pass_reused", "")
		result.action = "allow"
	}
	target, err := url.Parse(d.Origin)
	if err != nil || target.Host == "" || target.User != nil || (target.Scheme != "http" && target.Scheme != "https") {
		result = decision{"error", "INVALID_ORIGIN", result.score}
		jsonResponse(w, 502, map[string]string{"error": "Invalid origin"})
		return
	}
	useDemoOrigin(target, host, a.demoDomain)
	trace.add("origin", "forwarded", "")
	a.recordReputation(ctx, d.ID, ip, "allow")
	if requestBody != nil {
		replayRequestBody(r, requestBody)
	}
	failureStage := "dial_or_request"
	proxy := &httputil.ReverseProxy{
		Transport: measuredOrigin{a.origin, &a.metrics.origin},
		Rewrite: func(p *httputil.ProxyRequest) {
			p.SetURL(target)
			stripChallengeCookie(p.Out.Header)
			if modsecTx != nil {
				p.Out.Header.Set("Accept-Encoding", "identity")
			}
			p.Out.Header.Set("X-Forwarded-For", ip)
			p.Out.Header.Set("X-Forwarded-Proto", proto)
			p.Out.Header.Set("X-Forwarded-Host", r.Host)
			p.Out.Header.Set("X-Real-IP", ip)
		},
		ModifyResponse: func(resp *http.Response) error {
			defer func() {
				resp.Header.Del("Alt-Svc")
				a.protection.hardenResponse(resp.Header, proto)
				a.siteResponses[host].apply(resp.Header, proto)
			}()
			if modsecTx == nil {
				return nil
			}
			defer modsecTx.Close()
			body, err := modSecurityResponseBody(resp)
			if err != nil {
				failureStage = "read_origin_response"
				return err
			}
			verdict, err := modsecTx.Response(resp, body)
			if err != nil {
				failureStage = "inspect_origin_response"
				trace.add("modsecurity_response", "error", "")
				return err
			}
			a.logModSecurity(d.ID, "response", verdict)
			trace.modSecurity("modsecurity_response", verdict)
			if verdict.Blocked {
				result = decision{"block", "MODSECURITY_RESPONSE", 100}
				return modSecurityResponseBlocked{verdict.Status}
			}
			return nil
		},
		ErrorHandler: func(w http.ResponseWriter, _ *http.Request, err error) {
			var blocked modSecurityResponseBlocked
			if errors.As(err, &blocked) {
				jsonResponse(w, blocked.status, map[string]any{"blocked": true, "reason": "MODSECURITY_RESPONSE"})
				return
			}
			status, reason := http.StatusBadGateway, "BAD_GATEWAY"
			var timeout net.Error
			if errors.As(err, &timeout) && timeout.Timeout() {
				status, reason = http.StatusGatewayTimeout, "ORIGIN_TIMEOUT"
			}
			result = decision{"error", reason, result.score}
			trace.add("origin", "error", reason)
			log.Printf("origin proxy failed domain=%d host=%s upstream=%s phase=%s status=%d: %v",
				d.ID, host, target.Host, failureStage, status, err)
			jsonResponse(w, status, map[string]string{"error": http.StatusText(status)})
		},
	}
	proxy.ServeHTTP(w, r)
}

func unavailable(w http.ResponseWriter, err error) {
	log.Printf("proxy dependency: %v", err)
	jsonResponse(w, 503, map[string]string{"error": "Security service unavailable"})
}
