package api

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

type API struct {
	options   Options
	db        *sql.DB
	secret    []byte
	clientIP  func(*http.Request) (string, string)
	dnsSchema sync.Mutex
	dnsReady  bool
}

func New(db *sql.DB, secret string, clientIP func(*http.Request) (string, string), opts Options) *API {
	return &API{options: opts, db: db, secret: []byte(secret), clientIP: clientIP}
}

type user struct {
	ID       int64   `json:"-"`
	Name     string  `json:"name"`
	LastName string  `json:"last_name"`
	Email    string  `json:"email"`
	Role     string  `json:"role"`
	Image    *string `json:"profile_image"`
}

func (u user) admin() bool { return u.Role == "ADMIN" }

// Wrap handles migrated operations and passes other requests to the dashboard API.
func (a *API) Wrap(fallback http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, avatarPrefix) {
			a.avatar(w, r)
			return
		}
		if strings.HasPrefix(r.URL.Path, "/uploads/users/") && a.options.LegacyAvatarDir != "" {
			a.legacyAvatar(w, r)
			return
		}
		handler, id := endpoint(r.Method, r.URL.Path)
		role, managedID := managementRoute(r.Method, r.URL.Path)
		model, modelID := modelRoute(r.Method, r.URL.Path)
		dash, dashboardID := dashboardRoute(r.Method, r.URL.Path)
		security := securityEndpoint(r.Method, r.URL.Path)
		record := securityRecordRoute(r.Method, r.URL.Path)
		dnsDomain, dnsID, dnsExport := dnsRoute(r.URL.Path)
		token, apiKey := credentials(r)
		if len(a.secret) == 0 || (handler == "" && role.role == "" && model == "" && dash == "" && security.kind == "" && record.kind == "" && dnsDomain == 0) {
			fallback.ServeHTTP(w, r)
			return
		}
		switch handler {
		case "login":
			a.login(w, r)
			return
		case "mfa", "recovery":
			a.verifyMFA(w, r, handler == "recovery")
			return
		case "register":
			a.register(w, r)
			return
		case "forgot":
			a.forgotPassword(w, r)
			return
		case "reset":
			a.resetPassword(w, r)
			return
		case "refresh":
			a.refresh(w, r)
			return
		case "logout":
			a.cookie(w, r, "access_token", "", "/", -time.Second)
			a.cookie(w, r, "refresh_token", "", "/", -time.Second)
			a.cookie(w, r, pendingCookie, "", "/api/v1/auth/", -time.Second)
			w.WriteHeader(http.StatusNoContent)
			return
		}
		var u user
		var err error
		if token == "" && apiKey != "" {
			u, err = a.authenticateAPIKey(r.Context(), apiKey)
		} else {
			u, err = a.authenticate(r.Context(), token)
		}
		if errors.Is(err, errUnauthenticated) {
			w.Header().Set("WWW-Authenticate", `Bearer realm="api"`)
			send(w, http.StatusUnauthorized, map[string]string{"detail": "Authentication credentials were not provided or are invalid."})
			return
		}
		if err != nil {
			internalError(w, err)
			return
		}
		if dnsDomain != 0 {
			a.domainDNS(w, r, u, dnsDomain, dnsID, dnsExport)
			return
		}
		if record.kind != "" {
			a.securityRecords(w, r, u, record)
			return
		}
		if security.kind != "" {
			a.securityConfig(w, r, u, security)
			return
		}
		if dash != "" {
			switch dash {
			case "dashboard":
				a.dashboard(w, r, u)
			case "admin-analytics":
				a.adminAnalytics(w, r, u)
			case "alerts", "notifications", "audits":
				a.dashboardRecord(w, r, u, dash, dashboardID)
			default:
				a.domainAnalytics(w, r, u, dash)
			}
			return
		}
		if model != "" {
			a.manageModels(w, r, u, model, modelID)
			return
		}
		if role.role != "" {
			a.manageAccounts(w, r, u, role, managedID)
			return
		}
		switch handler {
		case "me":
			a.me(w, r, u)
		case "enroll", "confirm-enroll":
			a.enrollment(w, r, u, handler == "confirm-enroll")
		case "check-auth":
			u.formatImage()
			send(w, http.StatusOK, map[string]any{"authenticated": true, "success": true, "user": u})
		case "list":
			a.listDomains(w, r, u)
		case "get":
			a.getDomain(w, r, u, id)
		case "delete":
			a.deleteDomain(w, r, u, id)
		case "create", "update":
			a.writeDomain(w, r, u, id)
		}
	})
}

func endpoint(method, path string) (string, int64) {
	if method == http.MethodPost {
		switch path {
		case "/api/v1/auth/register":
			return "register", 0
		case "/api/v1/auth/forgot-password":
			return "forgot", 0
		case "/api/v1/users/twofactor-enable":
			return "enroll", 0
		case "/api/v1/users/twofactor-verify":
			return "confirm-enroll", 0
		case "/api/v1/auth/reset-password":
			return "reset", 0
		case "/api/v1/auth/login":
			return "login", 0
		case "/api/v1/auth/twofactor-verify", "/api/v1/auth/two-factor-verify":
			return "mfa", 0
		case "/api/v1/auth/twofactor-recovery":
			return "recovery", 0
		case "/api/v1/token/refresh":
			return "refresh", 0
		case "/api/v1/auth/logout":
			return "logout", 0
		}
	}
	switch path {
	case "/api/v1/users/me":
		if method == http.MethodGet || method == http.MethodHead || method == http.MethodPost {
			return "me", 0
		}
	case "/api/v1/auth/check-auth":
		if method == http.MethodGet || method == http.MethodHead {
			return "check-auth", 0
		}
	case "/api/v1/domains", "/api/v1/domains/":
		switch method {
		case http.MethodGet, http.MethodHead:
			return "list", 0
		case http.MethodPost:
			return "create", 0
		}
	default:
		if segment, ok := strings.CutPrefix(path, "/api/v1/domains/"); ok {
			if id, err := strconv.ParseInt(segment, 10, 64); err == nil && id > 0 {
				switch method {
				case http.MethodGet, http.MethodHead:
					return "get", id
				case http.MethodPut, http.MethodPatch:
					return "update", id
				case http.MethodDelete:
					return "delete", id
				}
			}
		}
	}
	return "", 0
}

func credentials(r *http.Request) (accessToken, apiKey string) {
	if cookie, err := r.Cookie("access_token"); err == nil {
		return cookie.Value, ""
	}
	auth := strings.Fields(r.Header.Get("Authorization"))
	if len(auth) == 2 && auth[0] == "Bearer" {
		return auth[1], ""
	}
	if key := r.Header.Get("X-API-Key"); key != "" {
		return "", key
	}
	if len(auth) == 2 && auth[0] == "Api-Key" {
		return "", auth[1]
	}
	return "", ""
}

var errUnauthenticated = errors.New("invalid access token")

func accessUser(secret []byte, token string, now int64) (int64, error) {
	return tokenUser(secret, token, "access", now)
}

func tokenUser(secret []byte, token, kind string, now int64) (int64, error) {
	if token == "" || len(token) > 4096 {
		return 0, errUnauthenticated
	}
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return 0, errUnauthenticated
	}
	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(parts[0] + "." + parts[1]))
	sig, err := base64.RawURLEncoding.Strict().DecodeString(parts[2])
	if err != nil || !hmac.Equal(mac.Sum(nil), sig) {
		return 0, errUnauthenticated
	}
	header, err := base64.RawURLEncoding.Strict().DecodeString(parts[0])
	if err != nil {
		return 0, errUnauthenticated
	}
	var metadata struct {
		Algorithm string `json:"alg"`
	}
	if err := json.Unmarshal(header, &metadata); err != nil || metadata.Algorithm != "HS256" {
		return 0, errUnauthenticated
	}
	body, err := base64.RawURLEncoding.Strict().DecodeString(parts[1])
	if err != nil {
		return 0, errUnauthenticated
	}
	var claims struct {
		User      json.RawMessage `json:"user_id"`
		Type      string          `json:"token_type"`
		Expires   int64           `json:"exp"`
		NotBefore int64           `json:"nbf"`
		IssuedAt  int64           `json:"iat"`
		JTI       string          `json:"jti"`
	}
	if err := json.Unmarshal(body, &claims); err != nil || claims.Type != kind || claims.JTI == "" ||
		claims.Expires <= now || claims.NotBefore > now || claims.IssuedAt > now {
		return 0, errUnauthenticated
	}
	id, err := strconv.ParseInt(strings.Trim(string(claims.User), `"`), 10, 64)
	if err != nil || id <= 0 {
		return 0, errUnauthenticated
	}
	return id, nil
}

func (a *API) authenticate(ctx context.Context, token string) (user, error) {
	id, err := accessUser(a.secret, token, time.Now().Unix())
	if err != nil {
		return user{}, err
	}
	var u user
	err = a.db.QueryRowContext(ctx, `SELECT id,name,last_name,email,role,profile_image
		FROM users WHERE id=$1 AND is_active`, id).Scan(&u.ID, &u.Name, &u.LastName, &u.Email, &u.Role, &u.Image)
	if errors.Is(err, sql.ErrNoRows) {
		return user{}, errUnauthenticated
	}
	return u, err
}

func (a *API) authenticateAPIKey(ctx context.Context, key string) (user, error) {
	if len(key) > 255 {
		return user{}, errUnauthenticated
	}
	var u user
	err := a.db.QueryRowContext(ctx, `SELECT u.id,u.name,u.last_name,u.email,u.role,u.profile_image
		FROM api_management_apikey k JOIN users u ON u.id=k.user_id
		WHERE k.key=$1 AND k.active AND u.is_active
		AND (k.expires_date IS NULL OR k.expires_date >= (now() AT TIME ZONE 'UTC')::date)`, key).
		Scan(&u.ID, &u.Name, &u.LastName, &u.Email, &u.Role, &u.Image)
	if errors.Is(err, sql.ErrNoRows) {
		return user{}, errUnauthenticated
	}
	return u, err
}

func send(w http.ResponseWriter, code int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(value)
}

func internalError(w http.ResponseWriter, err error) {
	log.Printf("dashboard API: %v", err)
	send(w, http.StatusInternalServerError, map[string]string{"detail": "Unable to complete the request."})
}
