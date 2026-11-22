package api

import (
	"bytes"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"log"
	"mime"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
	"unicode/utf8"
)

const avatarPrefix = "/uploads/go-avatars/"

type profile struct {
	ID           int64   `json:"id"`
	Name         string  `json:"name"`
	LastName     string  `json:"last_name"`
	Email        string  `json:"email"`
	Jobs         *string `json:"jobs"`
	Organization *string `json:"org_name"`
	Image        *string `json:"profile_image"`
	Active       bool    `json:"is_active"`
	MFA          bool    `json:"two_factor_enabled"`
	Confirmed    *string `json:"two_factor_confirmed_at"`
}

const profileColumns = "id,name,last_name,email,jobs,org_name,profile_image,is_active,two_factor_enabled,two_factor_confirmed_at::text"

func scanProfile(row interface{ Scan(...any) error }) (profile, error) {
	var p profile
	err := row.Scan(&p.ID, &p.Name, &p.LastName, &p.Email, &p.Jobs, &p.Organization, &p.Image, &p.Active, &p.MFA, &p.Confirmed)
	return p, err
}

func (p profile) response() profile {
	u := user{Image: p.Image}
	u.formatImage()
	p.Image = u.Image
	return p
}

func (a *API) me(w http.ResponseWriter, r *http.Request, u user) {
	ctx := r.Context()
	if r.Method == http.MethodGet || r.Method == http.MethodHead {
		p, err := scanProfile(a.db.QueryRowContext(ctx, "SELECT "+profileColumns+" FROM users WHERE id=$1", u.ID))
		if err != nil {
			internalError(w, err)
			return
		}
		send(w, 200, map[string]any{"success": true, "data": p.response()})
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 6<<20)
	var fields struct {
		Name         *string `json:"name"`
		LastName     *string `json:"last_name"`
		Email        *string `json:"email"`
		Jobs         *string `json:"jobs"`
		Organization *string `json:"org_name"`
	}
	invalid := func(field, message string) {
		send(w, 400, map[string]any{"success": false, "errors": map[string][]string{field: {message}}})
	}
	var imageData []byte
	var extension string
	if kind, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type")); kind == "multipart/form-data" {
		if err := r.ParseMultipartForm(1 << 20); err != nil {
			invalid("profile_image", "Invalid or oversized upload.")
			return
		}
		defer r.MultipartForm.RemoveAll()
		for name, pointer := range map[string]**string{"name": &fields.Name, "last_name": &fields.LastName, "email": &fields.Email, "jobs": &fields.Jobs, "org_name": &fields.Organization} {
			if r.MultipartForm.Value[name] != nil {
				value := r.PostFormValue(name)
				*pointer = &value
			}
		}
		file, _, err := r.FormFile("profile_image")
		if err == nil {
			defer file.Close()
			imageData, extension, err = readAvatar(file)
		}
		if err != nil && !errors.Is(err, http.ErrMissingFile) {
			invalid("profile_image", "Upload a valid JPEG, PNG, or GIF up to 5 MiB.")
			return
		}
	} else if err := json.NewDecoder(r.Body).Decode(&fields); err != nil {
		invalid("non_field_errors", "Invalid JSON request.")
		return
	}
	for name, value := range map[string]*string{"name": fields.Name, "last_name": fields.LastName, "email": fields.Email, "jobs": fields.Jobs, "org_name": fields.Organization} {
		if value == nil {
			continue
		}
		*value = strings.TrimSpace(*value)
		if name == "email" {
			if !validEmail(*value) {
				invalid(name, "Enter a valid email address.")
				return
			}
		} else if strings.ContainsRune(*value, 0) || utf8.RuneCountInString(*value) > 150 || (*value == "" && (name == "name" || name == "last_name")) {
			invalid(name, "Enter a valid value of at most 150 characters.")
			return
		}
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		internalError(w, err)
		return
	}
	defer tx.Rollback()
	old, err := scanProfile(tx.QueryRowContext(ctx, "SELECT "+profileColumns+" FROM users WHERE id=$1 FOR UPDATE", u.ID))
	if err != nil {
		internalError(w, err)
		return
	}
	var imagePath *string
	committed := false
	if extension != "" {
		var fullPath string
		imagePath, fullPath, err = storeAvatar(a.options.AvatarDir, imageData, extension)
		if err != nil {
			internalError(w, err)
			return
		}
		defer func() {
			if !committed {
				_ = os.Remove(fullPath)
			}
		}()
	}
	p, err := scanProfile(tx.QueryRowContext(ctx, `UPDATE users SET name=COALESCE($2,name),last_name=COALESCE($3,last_name),
	email=COALESCE($4,email),jobs=COALESCE($5,jobs),org_name=COALESCE($6,org_name),profile_image=COALESCE($7,profile_image),updated_at=now()
	WHERE id=$1 RETURNING `+profileColumns, u.ID, fields.Name, fields.LastName, fields.Email, fields.Jobs, fields.Organization, imagePath))
	if duplicateKey(err) {
		invalid("email", "user with this email already exists.")
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	if err := a.accountAudit(r, tx, u, "update", "User updated their profile.", map[string]profile{"original_data": old, "updated_data": p}); err != nil {
		internalError(w, err)
		return
	}
	if err := tx.Commit(); err != nil {
		internalError(w, err)
		return
	}
	committed = true
	if imagePath != nil {
		a.removeAvatar(old.Image)
	}
	send(w, 200, map[string]any{"success": true, "data": p.response(), "message": "Profile updated successfully!"})
}

func randomHex(size int) (string, error) {
	data := make([]byte, size)
	_, err := rand.Read(data)
	return hex.EncodeToString(data), err
}

func readAvatar(r io.Reader) ([]byte, string, error) {
	data, err := io.ReadAll(io.LimitReader(r, (5<<20)+1))
	if err != nil {
		return nil, "", err
	}
	if len(data) > 5<<20 {
		return nil, "", errors.New("avatar is too large")
	}
	cfg, format, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || cfg.Width <= 0 || cfg.Height <= 0 || cfg.Width > 4096 || cfg.Height > 4096 {
		return nil, "", errors.New("invalid avatar dimensions")
	}
	if _, _, err := image.Decode(bytes.NewReader(data)); err != nil {
		return nil, "", err
	}
	return data, format, nil
}

func validAvatarName(name string) bool {
	base, ext, ok := strings.Cut(name, ".")
	if !ok || len(base) != 32 || (ext != "jpeg" && ext != "png" && ext != "gif") {
		return false
	}
	_, err := hex.DecodeString(base)
	return err == nil
}

func (a *API) avatar(w http.ResponseWriter, r *http.Request) {
	name := strings.TrimPrefix(r.URL.Path, avatarPrefix)
	if (r.Method != http.MethodGet && r.Method != http.MethodHead) || !validAvatarName(name) {
		http.NotFound(w, r)
		return
	}
	f, err := os.Open(filepath.Join(a.options.AvatarDir, name))
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "image/"+filepath.Ext(name)[1:])
	w.Header().Set("X-Content-Type-Options", "nosniff")
	http.ServeContent(w, r, name, info.ModTime(), f)
}

func (a *API) accountAudit(r *http.Request, tx *sql.Tx, u user, action, message string, details any) error {
	return a.userAudit(r, tx, u, u.ID, action, message, details)
}

func (a *API) userAudit(r *http.Request, tx *sql.Tx, u user, subjectID int64, action, message string, details any) error {
	data, err := json.Marshal(details)
	if err != nil {
		return err
	}
	ip, _ := a.clientIP(r)
	_, err = tx.ExecContext(r.Context(), `INSERT INTO audit_audit
	(ip_address,object_type,object_id,message,action,details,created_by_id,updated_by_id,created_at,updated_at)
	VALUES ($1,'User',$2,$3,$4,$5,$6,$6,$7,$7)`, ip, subjectID, message, action, string(data), u.ID, time.Now().UTC().Format("2006-01-02"))
	return err
}

func (a *API) legacyAvatar(w http.ResponseWriter, r *http.Request) {
	name := strings.TrimPrefix(r.URL.Path, "/uploads/users/")
	switch strings.ToLower(filepath.Ext(name)) {
	case ".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp":
	default:
		http.NotFound(w, r)
		return
	}
	if (r.Method != http.MethodGet && r.Method != http.MethodHead) || filepath.Base(name) != name || strings.ContainsRune(name, '\\') {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("X-Content-Type-Options", "nosniff")
	http.ServeFile(w, r, filepath.Join(a.options.LegacyAvatarDir, name))
}

func (a *API) removeAvatar(previous *string) {
	if previous != nil && strings.HasPrefix(*previous, "go-avatars/") {
		name := strings.TrimPrefix(*previous, "go-avatars/")
		if validAvatarName(name) {
			if err := os.Remove(filepath.Join(a.options.AvatarDir, name)); err != nil && !errors.Is(err, os.ErrNotExist) {
				log.Printf("remove old avatar: %v", err)
			}
		}
	}
}
