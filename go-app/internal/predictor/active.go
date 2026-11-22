package predictor

import (
	"context"
	dbsql "database/sql"
	"errors"
)

func ActiveVersion(ctx context.Context, db *dbsql.DB) (int, error) {
	version := 1
	err := db.QueryRowContext(ctx, `SELECT version FROM training_modelversion
		WHERE is_active ORDER BY version DESC LIMIT 1`).Scan(&version)
	if errors.Is(err, dbsql.ErrNoRows) {
		return 1, nil
	}
	return version, err
}
