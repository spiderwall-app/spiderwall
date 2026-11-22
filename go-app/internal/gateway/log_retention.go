package gateway

import (
	"context"
	"database/sql"
	"log"
	"mime"
	"time"
)

func logContentType(value string) string {
	mediaType, _, err := mime.ParseMediaType(value)
	if err != nil {
		return ""
	}
	switch mediaType {
	case "application/json", "application/xml", "application/x-www-form-urlencoded",
		"application/octet-stream", "multipart/form-data", "text/plain", "text/html", "text/xml":
		return mediaType
	default:
		return ""
	}
}

func retainRequestLogs(ctx context.Context, db *sql.DB, days int) {
	ticker := time.NewTicker(5 * time.Minute)
	defer ticker.Stop()
	for ctx.Err() == nil {
		batchCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
		if err := expireRequestLogs(batchCtx, db, days); err != nil && ctx.Err() == nil {
			log.Printf("request log retention: %v", err)
		}
		cancel()
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

func expireRequestLogs(ctx context.Context, db *sql.DB, days int) error {
	for range 20 {
		result, err := db.ExecContext(ctx, `WITH expired AS (
			SELECT id FROM logs WHERE created_at < now() - make_interval(days => $1)
			ORDER BY created_at, id LIMIT 1000 FOR UPDATE SKIP LOCKED
		)
		DELETE FROM logs USING expired WHERE logs.id=expired.id`, days)
		if err != nil {
			return err
		}
		count, err := result.RowsAffected()
		if err != nil || count < 1000 {
			return err
		}
	}
	return nil
}
