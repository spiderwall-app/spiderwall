package api

import (
	"context"
	"database/sql"
	"encoding/csv"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"spiderwall/app/internal/predictor"
)

func modelRoute(method, path string) (string, int64) {
	if path != "/api/v1/train" && path != "/api/v1/training" &&
		!strings.HasPrefix(path, "/api/v1/train/") && !strings.HasPrefix(path, "/api/v1/training/") {
		return "", 0
	}
	_, relative, _ := strings.Cut(strings.TrimPrefix(path, "/api/v1/"), "/")
	relative = strings.TrimSuffix(relative, "/")
	switch {
	case relative == "models" && (method == http.MethodGet || method == http.MethodHead):
		return "models", 0
	case relative == "models/retrain" && method == http.MethodPost:
		return "retrain-model", 0
	case method == http.MethodPost && strings.HasPrefix(relative, "models/") && strings.HasSuffix(relative, "/toggle-status"):
		part := strings.TrimSuffix(strings.TrimPrefix(relative, "models/"), "/toggle-status")
		id, err := strconv.ParseInt(part, 10, 64)
		if err == nil && id > 0 && strings.Trim(part, "0123456789") == "" {
			return "activate-model", id
		}
	}
	return "", 0
}

type modelVersion struct {
	ID        int64   `json:"id"`
	Version   int     `json:"version"`
	Accuracy  float64 `json:"accuracy"`
	Precision float64 `json:"percision"`
	Recall    float64 `json:"recall"`
	Active    bool    `json:"is_active"`
	TrainedAt string  `json:"trained_at"`
	CreatedBy *int64  `json:"created_by"`
}

func (a *API) manageModels(w http.ResponseWriter, r *http.Request, u user, route string, id int64) {
	if !u.admin() {
		modelError(w, 403, "Only administrators can manage model versions.")
		return
	}
	switch route {
	case "models":
		a.listModels(w, r)
	case "activate-model":
		a.activateModel(w, r, id)
	case "retrain-model":
		a.retrainModel(w, r, u)
	}
}

func (a *API) domainModel(w http.ResponseWriter, r *http.Request, u user, id int64) {
	ctx := r.Context()
	var enabled bool
	err := a.db.QueryRowContext(ctx, `SELECT COALESCE(p.ai_protection,true)
		FROM domains d LEFT JOIN domain_policy_domainpolicy p ON p.domain_id=d.id
		WHERE d.id=$1 AND ($2 OR d.user_id=$3)`, id, u.admin(), u.ID).Scan(&enabled)
	if configDBError(w, err, "Domain") {
		return
	}
	version, err := predictor.ActiveVersion(ctx, a.db)
	if configDBError(w, err, "Model") {
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	configData(w, 200, map[string]any{"version": version, "ai_enabled": enabled}, "")
}

func (a *API) listModels(w http.ResponseWriter, r *http.Request) {
	if a.resourcePage(w, r, "models", `SELECT id,version,accuracy,percision,recall,is_active,trained_at::text AS trained_at,created_by_id AS created_by FROM training_modelversion`) {
		return
	}
	rows, err := a.db.QueryContext(r.Context(), `SELECT id, version, accuracy, percision, recall, is_active, trained_at::text, created_by_id
		FROM training_modelversion ORDER BY version DESC, id DESC`)
	if err != nil {
		internalError(w, err)
		return
	}
	defer rows.Close()
	items := make([]modelVersion, 0)
	for rows.Next() {
		var m modelVersion
		if err := rows.Scan(&m.ID, &m.Version, &m.Accuracy, &m.Precision, &m.Recall, &m.Active, &m.TrainedAt, &m.CreatedBy); err != nil {
			internalError(w, err)
			return
		}
		items = append(items, m)
	}
	if err := rows.Err(); err != nil {
		internalError(w, err)
		return
	}
	send(w, 200, map[string]any{"success": true, "data": items})
}

func (a *API) activateModel(w http.ResponseWriter, r *http.Request, id int64) {
	ctx := r.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		internalError(w, err)
		return
	}
	defer tx.Rollback()
	// Serialize activations so concurrent requests cannot enable two versions.
	if _, err := tx.ExecContext(ctx, "SELECT pg_advisory_xact_lock(938526001)"); err != nil {
		internalError(w, err)
		return
	}
	var version int
	var active bool
	err = tx.QueryRowContext(ctx, "SELECT version,is_active FROM training_modelversion WHERE id=$1 FOR UPDATE", id).Scan(&version, &active)
	if errors.Is(err, sql.ErrNoRows) {
		modelError(w, 404, "Please provide correct data.")
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	if active {
		modelError(w, 200, "At least one model must remain active.")
		return
	}
	if err := predictor.Available(version); err != nil {
		log.Printf("activate model %d: %v", version, err)
		modelError(w, 409, "This model has no usable Go prediction artifact.")
		return
	}
	if _, err := tx.ExecContext(ctx, "UPDATE training_modelversion SET is_active=(id=$1) WHERE is_active OR id=$1", id); err != nil {
		internalError(w, err)
		return
	}
	if err := tx.Commit(); err != nil {
		internalError(w, err)
		return
	}
	send(w, 200, map[string]any{"success": true, "message": "Model activated successfully."})
}

type metrics struct {
	Accuracy  float64  `json:"accuracy"`
	Precision float64  `json:"precision"`
	Recall    float64  `json:"recall"`
	Records   int      `json:"training_records"`
	Classes   []string `json:"classes"`
}

func (a *API) retrainModel(w http.ResponseWriter, r *http.Request, u user) {
	script, dir := os.Getenv("MODEL_TRAINER_SCRIPT"), os.Getenv("GO_MODEL_EXPORT_DIR")
	if script == "" || dir == "" {
		modelError(w, 503, "Model training is not configured.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 15*time.Minute)
	defer cancel()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		internalError(w, err)
		return
	}
	defer tx.Rollback()
	var acquired bool
	if err := tx.QueryRowContext(ctx, "SELECT pg_try_advisory_xact_lock(938526002)").Scan(&acquired); err != nil {
		internalError(w, err)
		return
	}
	if !acquired {
		modelError(w, 409, "A model is already being trained.")
		return
	}
	var previous int
	if err := tx.QueryRowContext(ctx, "SELECT COALESCE(MAX(version),0) FROM training_modelversion").Scan(&previous); err != nil {
		internalError(w, err)
		return
	}
	stage, err := os.MkdirTemp(dir, "training-")
	if err != nil {
		internalError(w, err)
		return
	}
	defer os.RemoveAll(stage)
	logFile := filepath.Join(stage, "logs.csv")
	count, err := exportTrainingLogs(ctx, tx, logFile)
	if err != nil {
		internalError(w, err)
		return
	}
	if count == 0 {
		modelError(w, 200, "There is no data available for training the model.")
		return
	}
	args := []string{script, "--logs", logFile, "--output", stage}
	if previous > 0 {
		name := fmt.Sprintf("v%d_dataset.csv", previous)
		for _, root := range []string{dir, os.Getenv("MODEL_BASE_DATASET_DIR")} {
			if root == "" {
				continue
			}
			candidate := filepath.Join(root, name)
			if _, err := os.Stat(candidate); err == nil {
				args = append(args, "--previous", candidate)
				break
			} else if !errors.Is(err, os.ErrNotExist) {
				internalError(w, err)
				return
			}
		}
	}
	python := os.Getenv("MODEL_TRAINER_PYTHON")
	if python == "" {
		python = "python3"
	}
	cmd := exec.CommandContext(ctx, python, args...)
	// Keep dependency tracebacks and training data off the HTTP response.
	cmd.Stderr = io.Discard
	out, err := cmd.Output()
	if err != nil {
		log.Printf("model training: %v", err)
		modelError(w, 200, "Model training failed. Check that the dataset has enough records across multiple classes.")
		return
	}
	var score metrics
	if err := json.Unmarshal(out, &score); err != nil {
		internalError(w, err)
		return
	}
	if score.Records <= 0 || len(score.Classes) < 2 {
		internalError(w, errors.New("invalid trainer result"))
		return
	}
	modelPath := filepath.Join(stage, "model.json.gz")
	if err := predictor.ValidateFile(modelPath); err != nil {
		internalError(w, err)
		return
	}
	version := previous + 1
	destination := filepath.Join(dir, fmt.Sprintf("model_v%d_waf.json.gz", version))
	datasetPath := filepath.Join(dir, fmt.Sprintf("v%d_dataset.csv", version))
	var modelID int64
	err = tx.QueryRowContext(ctx, `INSERT INTO training_modelversion
		(version,accuracy,percision,recall,model_path,is_active,trained_at,created_by_id)
		VALUES ($1,$2,$3,$4,$5,false,current_date,$6) RETURNING id`,
		version, score.Accuracy, score.Precision, score.Recall, destination, u.ID).Scan(&modelID)
	if err != nil {
		internalError(w, err)
		return
	}
	data, err := json.Marshal(struct {
		Version int `json:"version"`
		metrics
	}{version, score})
	if err != nil {
		internalError(w, err)
		return
	}
	ip, _ := a.clientIP(r)
	if _, err := tx.ExecContext(ctx, `INSERT INTO audit_audit
		(ip_address,object_type,object_id,message,action,details,created_by_id,updated_by_id,created_at,updated_at)
		VALUES ($1,'ModelVersion',$2,$3,'Create',$4,$5,$5,current_date,current_date)`,
		ip, modelID, fmt.Sprintf("AI-WAF model v%d trained by %s", version, u.Name), string(data), u.ID); err != nil {
		internalError(w, err)
		return
	}
	if err := os.Rename(filepath.Join(stage, "dataset.csv"), datasetPath); err != nil {
		internalError(w, err)
		return
	}
	if err := os.Rename(modelPath, destination); err != nil {
		_ = os.Remove(datasetPath)
		internalError(w, err)
		return
	}
	// If COMMIT's outcome is uncertain, keep the artifacts so a committed row
	// remains usable. A later training attempt can replace orphaned artifacts.
	if err := tx.Commit(); err != nil {
		internalError(w, err)
		return
	}
	send(w, 200, map[string]any{"success": true, "message": "Model Trained successfully!"})
}

func exportTrainingLogs(ctx context.Context, tx *sql.Tx, path string) (int, error) {
	rows, err := tx.QueryContext(ctx, `SELECT method,length,sql_keyword_count,xss_keyword_count,traversal_count,
		special_char_count,encoded_char_count,classification
		FROM logs ORDER BY id`)
	if err != nil {
		return 0, err
	}
	defer rows.Close()
	file, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return 0, err
	}
	defer file.Close()
	writer := csv.NewWriter(file)
	if err := writer.Write([]string{"method", "length", "sql_keyword_count", "xss_keyword_count", "traversal_count", "special_char_count", "encoded_char_count", "classification"}); err != nil {
		return 0, err
	}
	count := 0
	for rows.Next() {
		var row [8]string
		if err := rows.Scan(&row[0], &row[1], &row[2], &row[3], &row[4], &row[5], &row[6], &row[7]); err != nil {
			return 0, err
		}
		if err := writer.Write(row[:]); err != nil {
			return 0, err
		}
		count++
	}
	if err := rows.Err(); err != nil {
		return 0, err
	}
	writer.Flush()
	return count, errors.Join(writer.Error(), file.Close())
}

func modelError(w http.ResponseWriter, status int, message string) {
	send(w, status, map[string]any{"success": false, "message": message})
}
