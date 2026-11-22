package api

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/lib/pq"
	"golang.org/x/crypto/pbkdf2"
)

const passwordIterations = 1200000

func hashPassword(password string) (string, error) {
	var salt [16]byte
	if _, err := rand.Read(salt[:]); err != nil {
		return "", err
	}
	s := base64.RawURLEncoding.EncodeToString(salt[:])
	digest := pbkdf2.Key([]byte(password), []byte(s), passwordIterations, sha256.Size, sha256.New)
	return fmt.Sprintf("pbkdf2_sha256$%d$%s$%s", passwordIterations, s, base64.StdEncoding.EncodeToString(digest)), nil
}

func passwordErrors(password, confirm string) map[string][]string {
	fields := make(map[string][]string)
	if utf8.RuneCountInString(password) < 8 {
		fields["password"] = []string{"Password must be at least 8 characters"}
	}
	if password != confirm {
		fields["non_field_errors"] = []string{"The confirm password does not match with password."}
	}
	return fields
}

func (a *API) resetPassword(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Token    string `json:"token"`
		Password string `json:"password"`
		Confirm  string `json:"confirm_password"`
	}
	reject := func(fields map[string][]string) {
		send(w, 400, map[string]any{"success": false, "message": "Invalid data provided.", "errors": fields})
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10)).Decode(&input); err != nil {
		reject(map[string][]string{"non_field_errors": {"Invalid JSON request."}})
		return
	}
	input.Password = strings.TrimSpace(input.Password)
	input.Confirm = strings.TrimSpace(input.Confirm)
	fields := passwordErrors(input.Password, input.Confirm)
	if input.Token == "" {
		fields["token"] = []string{"This field is required."}
	}
	if len(fields) > 0 {
		reject(fields)
		return
	}
	digest := sha256.Sum256([]byte(input.Token))
	var valid bool
	if err := a.db.QueryRowContext(r.Context(), "SELECT EXISTS(SELECT 1 FROM users_resetpassword WHERE token=$1 AND expire_date>now())", hex.EncodeToString(digest[:])).Scan(&valid); err != nil {
		internalError(w, err)
		return
	}
	if !valid {
		reject(map[string][]string{"token": {"Invalid or expired reset token."}})
		return
	}
	encoded, err := hashPassword(input.Password)
	if err != nil {
		internalError(w, err)
		return
	}
	var changed bool
	err = a.db.QueryRowContext(r.Context(), `
		WITH consumed AS (
			DELETE FROM users_resetpassword WHERE id=(
				SELECT id FROM users_resetpassword WHERE token=$1 AND expire_date>now() ORDER BY id LIMIT 1
			) RETURNING user_id_id
		), updated AS (
			UPDATE users SET password=$2 FROM consumed WHERE users.id=consumed.user_id_id RETURNING users.id
		)
		SELECT EXISTS(SELECT 1 FROM updated)`, hex.EncodeToString(digest[:]), encoded).Scan(&changed)
	if err != nil {
		internalError(w, err)
		return
	}
	if !changed {
		reject(map[string][]string{"token": {"Invalid or expired reset token."}})
		return
	}
	send(w, 200, map[string]any{"success": true, "message": "Password changed successfully!"})
}

func (a *API) register(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Email        string  `json:"email"`
		Name         string  `json:"name"`
		LastName     string  `json:"last_name"`
		Password     string  `json:"password"`
		Confirm      string  `json:"confirm_password"`
		Jobs         *string `json:"jobs"`
		Organization *string `json:"org_name"`
	}
	reject := func(fields map[string][]string) {
		send(w, 400, map[string]any{"success": false, "message": "Please provide correct data.", "errors": fields})
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10)).Decode(&input); err != nil {
		reject(map[string][]string{"non_field_errors": {"Invalid JSON request."}})
		return
	}
	input.Email = strings.TrimSpace(input.Email)
	input.Name = strings.TrimSpace(input.Name)
	input.LastName = strings.TrimSpace(input.LastName)
	input.Password = strings.TrimSpace(input.Password)
	input.Confirm = strings.TrimSpace(input.Confirm)
	fields := passwordErrors(input.Password, input.Confirm)
	if !validEmail(input.Email) {
		fields["email"] = []string{"Enter a valid email address."}
	}
	for name, value := range map[string]*string{"name": &input.Name, "last_name": &input.LastName, "jobs": input.Jobs, "org_name": input.Organization} {
		if value == nil {
			continue
		}
		*value = strings.TrimSpace(*value)
		if *value == "" && (name == "name" || name == "last_name") {
			fields[name] = []string{"This field may not be blank."}
		}
		if utf8.RuneCountInString(*value) > 150 || strings.ContainsRune(*value, 0) {
			fields[name] = []string{"Enter a valid value of at most 150 characters."}
		}
	}
	if len(fields) > 0 {
		reject(fields)
		return
	}
	password, err := hashPassword(input.Password)
	if err != nil {
		internalError(w, err)
		return
	}
	u, err := readLoginUser(a.db.QueryRowContext(r.Context(), `INSERT INTO users
		(email,name,last_name,password,jobs,org_name,role,is_active,is_superuser,is_verified,two_factor_enabled,created_at)
		VALUES ($1,$2,$3,$4,$5,$6,'USER',true,false,false,false,now()) RETURNING `+loginColumns,
		input.Email, input.Name, input.LastName, password, input.Jobs, input.Organization))
	if duplicateKey(err) {
		reject(map[string][]string{"email": {"user with this email already exists."}})
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	send(w, 201, map[string]any{"success": true, "message": "User registered successfully!", "user": u})
}

func duplicateKey(err error) bool {
	var pqErr *pq.Error
	return errors.As(err, &pqErr) && pqErr.Code == "23505"
}
