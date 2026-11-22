package api

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/lib/pq"
)

type managementRole struct {
	role, singular, plural string
}

var managedUsers = managementRole{"USER", "User", "users"}
var managedAdmins = managementRole{"ADMIN", "Administrator", "administrators"}

func managementRoute(method, path string) (managementRole, int64) {
	base, rest, ok := strings.Cut(strings.TrimPrefix(path, "/api/v1/"), "/")
	if !strings.HasPrefix(path, "/api/v1/") {
		return managementRole{}, 0
	}
	var role managementRole
	switch base {
	case "users":
		role = managedUsers
	case "admins":
		role = managedAdmins
	default:
		return managementRole{}, 0
	}
	if !ok || rest == "" {
		switch method {
		case http.MethodGet, http.MethodHead, http.MethodPost:
			return role, 0
		}
		return managementRole{}, 0
	}
	if strings.Trim(rest, "0123456789") != "" {
		return managementRole{}, 0
	}
	id, err := strconv.ParseInt(rest, 10, 64)
	if err != nil || id <= 0 {
		return managementRole{}, 0
	}
	switch method {
	case http.MethodGet, http.MethodHead, http.MethodPut, http.MethodPatch, http.MethodDelete:
		return role, id
	default:
		return managementRole{}, 0
	}
}

func managedResponse(p profile, role managementRole) map[string]any {
	p = p.response()
	out := map[string]any{"id": p.ID, "name": p.Name, "last_name": p.LastName, "email": p.Email,
		"jobs": p.Jobs, "org_name": p.Organization, "profile_image": p.Image, "is_active": p.Active}
	if role.role == "USER" {
		out["two_factor_enabled"], out["two_factor_confirmed_at"] = p.MFA, p.Confirmed
	}
	return out
}

func (a *API) manageAccounts(w http.ResponseWriter, r *http.Request, actor user, role managementRole, id int64) {
	if !actor.admin() {
		verb := "manage"
		switch r.Method {
		case http.MethodGet, http.MethodHead:
			if id != 0 {
				verb = "view"
			}
		case http.MethodPost:
			verb = "create"
		case http.MethodPut, http.MethodPatch:
			verb = "update"
		case http.MethodDelete:
			verb = "delete"
		}
		send(w, 403, map[string]any{"success": false, "message": "Only administrators can " + verb + " " + role.plural + "."})
		return
	}
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		a.changeManagedAccount(w, r, actor, role, id)
		return
	}
	ctx := r.Context()
	if id != 0 {
		p, err := scanProfile(a.db.QueryRowContext(ctx, "SELECT "+profileColumns+" FROM users WHERE id=$1 AND role=$2", id, role.role))
		if managedError(w, err) {
			return
		}
		send(w, 200, map[string]any{"success": true, "data": managedResponse(p, role)})
		return
	}
	columns := `id,name,last_name,email,jobs,org_name,is_active,is_verified,
		CASE WHEN profile_image IS NOT NULL AND profile_image<>'' THEN '/uploads/'||ltrim(profile_image,'/') END AS profile_image`
	if role.role == "USER" {
		columns += ",two_factor_enabled,two_factor_confirmed_at::text AS two_factor_confirmed_at"
	}
	if a.resourcePage(w, r, "accounts", "SELECT "+columns+" FROM users WHERE role=$1", role.role) {
		return
	}
	rows, err := a.db.QueryContext(ctx, "SELECT "+profileColumns+" FROM users WHERE role=$1 ORDER BY id DESC", role.role)
	if managedError(w, err) {
		return
	}
	defer rows.Close()
	items := make([]map[string]any, 0)
	for rows.Next() {
		p, err := scanProfile(rows)
		if managedError(w, err) {
			return
		}
		items = append(items, managedResponse(p, role))
	}
	if managedError(w, rows.Err()) {
		return
	}
	send(w, 200, map[string]any{"success": true, "data": items})
}

type managedInput struct {
	Name         *string `json:"name"`
	LastName     *string `json:"last_name"`
	Email        *string `json:"email"`
	Jobs         *string `json:"jobs"`
	Organization *string `json:"org_name"`
	Password     *string `json:"password"`
	Active       *bool   `json:"is_active"`
	image        []byte
	extension    string
}

func decodeManagedAccount(w http.ResponseWriter, r *http.Request) (managedInput, map[string][]string) {
	var input managedInput
	r.Body = http.MaxBytesReader(w, r.Body, 6<<20)
	if kind, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type")); kind == "multipart/form-data" {
		if err := r.ParseMultipartForm(1 << 20); err != nil {
			if r.MultipartForm != nil {
				defer r.MultipartForm.RemoveAll()
			}
			return input, map[string][]string{"profile_image": {"Invalid or oversized upload."}}
		}
		defer r.MultipartForm.RemoveAll()
		for name, pointer := range map[string]**string{"name": &input.Name, "last_name": &input.LastName, "email": &input.Email, "jobs": &input.Jobs, "org_name": &input.Organization, "password": &input.Password} {
			if r.MultipartForm.Value[name] != nil {
				value := r.PostFormValue(name)
				*pointer = &value
			}
		}
		if r.MultipartForm.Value["is_active"] != nil {
			active, err := strconv.ParseBool(r.PostFormValue("is_active"))
			if err != nil {
				return input, map[string][]string{"is_active": {"Enter a valid boolean."}}
			}
			input.Active = &active
		}
		file, _, err := r.FormFile("profile_image")
		if err == nil {
			defer file.Close()
			input.image, input.extension, err = readAvatar(file)
		}
		if err != nil && !errors.Is(err, http.ErrMissingFile) {
			return input, map[string][]string{"profile_image": {"Upload a valid JPEG, PNG, or GIF up to 5 MiB."}}
		}
	} else {
		decoder := json.NewDecoder(r.Body)
		// Accept only a JSON object and reject a trailing payload.
		var body json.RawMessage
		if err := decoder.Decode(&body); err != nil || !bytes.HasPrefix(bytes.TrimSpace(body), []byte("{")) ||
			decoder.Decode(new(any)) != io.EOF || json.Unmarshal(body, &input) != nil {
			return input, map[string][]string{"non_field_errors": {"Invalid JSON request."}}
		}
	}
	fields := make(map[string][]string)
	for field, value := range map[string]*string{"name": input.Name, "last_name": input.LastName, "email": input.Email, "jobs": input.Jobs, "org_name": input.Organization} {
		required := field == "name" || field == "last_name" || field == "email"
		if value == nil {
			if required && r.Method != http.MethodPatch {
				fields[field] = []string{"This field is required."}
			}
			continue
		}
		*value = strings.TrimSpace(*value)
		switch {
		case field == "email":
			if !validEmail(*value) {
				fields[field] = []string{"Enter a valid email address."}
			}
		case strings.ContainsRune(*value, 0) || utf8.RuneCountInString(*value) > 150 || (required && *value == ""):
			fields[field] = []string{"Enter a valid value of at most 150 characters."}
		}
	}
	if input.Password != nil {
		*input.Password = strings.TrimSpace(*input.Password)
		if *input.Password == "" && r.Method != http.MethodPost {
			input.Password = nil
		}
	}
	if r.Method == http.MethodPost && input.Password == nil {
		fields["password"] = []string{"This field is required."}
	}
	if input.Password != nil && utf8.RuneCountInString(*input.Password) < 8 {
		fields["password"] = []string{"Password must be at least 8 characters"}
	}
	return input, fields
}

func (a *API) changeManagedAccount(w http.ResponseWriter, r *http.Request, actor user, role managementRole, id int64) {
	ctx := r.Context()
	var input managedInput
	var password *string
	if r.Method != http.MethodDelete {
		var fields map[string][]string
		input, fields = decodeManagedAccount(w, r)
		if len(fields) != 0 {
			invalidDomain(w, 0, fields)
			return
		}
		if input.Password != nil {
			hash, err := hashPassword(*input.Password)
			if managedError(w, err) {
				return
			}
			password = &hash
		}
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if managedError(w, err) {
		return
	}
	defer tx.Rollback()
	// Serialize management writes so administrator deletion and deactivation
	// validate permissions against the current state.
	if _, err := tx.ExecContext(ctx, "SELECT pg_advisory_xact_lock(836742911)"); managedError(w, err) {
		return
	}
	var authorized bool
	if err := tx.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM users WHERE id=$1 AND is_active AND role='ADMIN')", actor.ID).Scan(&authorized); managedError(w, err) {
		return
	}
	if !authorized {
		send(w, 403, map[string]any{"success": false, "message": "Only active administrators can manage accounts."})
		return
	}
	var previous, current profile
	if id != 0 {
		previous, err = scanProfile(tx.QueryRowContext(ctx, "SELECT "+profileColumns+" FROM users WHERE id=$1 AND role=$2 FOR UPDATE", id, role.role))
		if managedError(w, err) {
			return
		}
	}
	if r.Method == http.MethodDelete {
		a.removeManagedAccount(w, r, tx, actor, role, previous)
		return
	}
	if previous.ID == actor.ID && input.Active != nil && !*input.Active {
		var another bool
		if err := tx.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM users WHERE role='ADMIN' AND is_active AND id<>$1)", actor.ID).Scan(&another); managedError(w, err) {
			return
		}
		if !another {
			send(w, 400, map[string]any{"success": false, "message": "The last active administrator cannot be deactivated."})
			return
		}
	}
	var avatar *string
	var newFile string
	var committed bool
	if input.extension != "" {
		avatar, newFile, err = storeAvatar(a.options.AvatarDir, input.image, input.extension)
		if managedError(w, err) {
			return
		}
		defer func() {
			if !committed {
				_ = os.Remove(newFile)
			}
		}()
	}
	action, message, status := "update", role.singular+" updated successfully.", http.StatusOK
	if id == 0 {
		current, err = scanProfile(tx.QueryRowContext(ctx, `INSERT INTO users
			(name,last_name,email,jobs,org_name,password,is_active,role,profile_image,is_superuser,is_verified,two_factor_enabled,created_at)
			VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7,true),$8,$9,false,false,false,now()) RETURNING `+profileColumns,
			input.Name, input.LastName, input.Email, input.Jobs, input.Organization, password, input.Active, role.role, avatar))
		action, message, status = "create", role.singular+" created successfully.", http.StatusCreated
	} else {
		current, err = scanProfile(tx.QueryRowContext(ctx, `UPDATE users SET name=COALESCE($2,name),last_name=COALESCE($3,last_name),
			email=COALESCE($4,email),jobs=COALESCE($5,jobs),org_name=COALESCE($6,org_name),password=COALESCE($7,password),
			is_active=COALESCE($8,is_active),profile_image=COALESCE($9,profile_image),updated_at=now()
			WHERE id=$1 RETURNING `+profileColumns, id, input.Name, input.LastName, input.Email, input.Jobs, input.Organization, password, input.Active, avatar))
	}
	if duplicateKey(err) {
		invalidDomain(w, 0, map[string][]string{"email": {"user with this email already exists."}})
		return
	}
	if managedError(w, err) {
		return
	}
	out := managedResponse(current, role)
	details := map[string]any{"updated_data": out, "original_data": managedResponse(previous, role)}
	if id == 0 {
		details = map[string]any{"created_account": out}
	}
	if managedError(w, a.userAudit(r, tx, actor, current.ID, action, message, details)) || managedError(w, tx.Commit()) {
		return
	}
	committed = true
	if avatar != nil {
		a.removeAvatar(previous.Image)
	}
	send(w, status, map[string]any{"success": true, "data": out, "message": message})
}

func (a *API) removeManagedAccount(w http.ResponseWriter, r *http.Request, tx *sql.Tx, actor user, role managementRole, target profile) {
	ctx := r.Context()
	rows, err := tx.QueryContext(ctx, `WITH RECURSIVE descendants(id) AS (
		SELECT id FROM users WHERE id=$1 UNION SELECT u.id FROM users u JOIN descendants d ON u.created_by_id=d.id
	) SELECT u.id,u.profile_image FROM users u JOIN descendants d ON u.id=d.id ORDER BY u.id FOR UPDATE OF u`, target.ID)
	if managedError(w, err) {
		return
	}
	defer rows.Close()
	var ids []int64
	var images []*string
	for rows.Next() {
		var id int64
		var image *string
		if managedError(w, rows.Scan(&id, &image)) {
			return
		}
		if id == actor.ID {
			send(w, 400, map[string]any{"success": false, "message": "You cannot delete your own administrator account."})
			return
		}
		ids = append(ids, id)
		images = append(images, image)
	}
	if managedError(w, rows.Err()) || managedError(w, rows.Close()) {
		return
	}
	if managedError(w, deleteAccountRecords(ctx, tx, ids)) {
		return
	}
	message := role.singular + " deleted successfully."
	if managedError(w, a.userAudit(r, tx, actor, target.ID, "delete", message, map[string]any{"deleted_account": managedResponse(target, role)})) || managedError(w, tx.Commit()) {
		return
	}
	for _, image := range images {
		a.removeAvatar(image)
	}
	send(w, 200, map[string]any{"success": true, "message": message})
}

func deleteAccountRecords(ctx context.Context, tx *sql.Tx, ids []int64) error {
	users := pq.Array(ids)
	rows, err := tx.QueryContext(ctx, `SELECT id FROM domains
		WHERE user_id=ANY($1) OR created_by_id=ANY($1) OR updated_by_id=ANY($1) ORDER BY id FOR UPDATE`, users)
	if err != nil {
		return err
	}
	defer rows.Close()
	var domains []int64
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			return err
		}
		domains = append(domains, id)
	}
	if err := rows.Err(); err != nil {
		return err
	}
	if err := rows.Close(); err != nil {
		return err
	}
	if err := deleteDomains(ctx, tx, domains); err != nil {
		return err
	}
	for _, query := range []string{
		"DELETE FROM notification_notificationdelivery WHERE notification_id IN (SELECT id FROM notification_notification WHERE recipient_id=ANY($1))",
		"DELETE FROM notification_notification WHERE recipient_id=ANY($1)",
		"DELETE FROM api_management_apikey WHERE user_id=ANY($1)",
		"DELETE FROM django_admin_log WHERE user_id=ANY($1)",
		"DELETE FROM ips_ipaddress WHERE created_by_id=ANY($1) OR updated_by_id=ANY($1)",
		"DELETE FROM users_groups WHERE user_id=ANY($1)",
		"DELETE FROM users_user_permissions WHERE user_id=ANY($1)",
		"DELETE FROM users_resetpassword WHERE user_id_id=ANY($1)",
		"UPDATE alert_alerthistory SET updated_by_id=NULL WHERE updated_by_id=ANY($1)",
		"UPDATE audit_audit SET created_by_id=NULL WHERE created_by_id=ANY($1)",
		"UPDATE audit_audit SET updated_by_id=NULL WHERE updated_by_id=ANY($1)",
		"UPDATE rule_engine_rule SET created_by_id=NULL WHERE created_by_id=ANY($1)",
		"UPDATE rule_engine_rule SET updated_by_id=NULL WHERE updated_by_id=ANY($1)",
		"UPDATE rule_engine_rulegroup SET created_by_id=NULL WHERE created_by_id=ANY($1)",
		"UPDATE rule_engine_rulegroup SET updated_by_id=NULL WHERE updated_by_id=ANY($1)",
		"UPDATE training_modelversion SET created_by_id=NULL WHERE created_by_id=ANY($1)",
		"DELETE FROM users WHERE id=ANY($1)",
	} {
		if _, err := tx.ExecContext(ctx, query, users); err != nil {
			return err
		}
	}
	return nil
}

func managedError(w http.ResponseWriter, err error) bool {
	if errors.Is(err, sql.ErrNoRows) {
		send(w, 404, map[string]string{"detail": "No User matches the given query."})
	} else if err != nil {
		internalError(w, err)
	}
	return err != nil
}

func storeAvatar(root string, data []byte, extension string) (*string, string, error) {
	name, err := randomHex(16)
	if err != nil {
		return nil, "", err
	}
	name += "." + extension
	if err := os.MkdirAll(root, 0700); err != nil {
		return nil, "", err
	}
	full := filepath.Join(root, name)
	if err := os.WriteFile(full, data, 0600); err != nil {
		_ = os.Remove(full)
		return nil, "", err
	}
	relative := "go-avatars/" + name
	return &relative, full, nil
}
