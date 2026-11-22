package gateway

import (
	"context"
	"strings"
	"sync"
	"time"

	"spiderwall/app/internal/modsecurity"
)

type decisionStep struct {
	Stage     string   `json:"stage"`
	Outcome   string   `json:"outcome"`
	Detail    string   `json:"detail,omitempty"`
	RuleIDs   []string `json:"rule_ids,omitempty"`
	Model     int      `json:"model_version,omitempty"`
	Score     *int     `json:"score,omitempty"`
	Challenge *int     `json:"challenge_threshold,omitempty"`
	Block     *int     `json:"block_threshold,omitempty"`
}

type decisionTrace []decisionStep

func (t *decisionTrace) add(stage, outcome, detail string) {
	*t = append(*t, decisionStep{Stage: stage, Outcome: outcome, Detail: detail})
}

func (t *decisionTrace) recordScore(result decision, settings policy) {
	*t = append(*t, decisionStep{Stage: "risk_score", Outcome: result.action, Detail: result.reason,
		Score: &result.score, Challenge: &settings.challenge, Block: &settings.block})
}

func (t *decisionTrace) modSecurity(stage string, verdict modsecurity.Verdict) {
	step := decisionStep{Stage: stage, Outcome: "allow"}
	if verdict.Blocked {
		step.Outcome = "block"
	}
	if verdict.RuleIDs != "" {
		step.RuleIDs = strings.Split(verdict.RuleIDs, ",")
	}
	*t = append(*t, step)
}

type decisionTraceSchema struct {
	mu    sync.Mutex
	ready bool
	retry time.Time
}

func (a *app) ensureDecisionTrace(ctx context.Context) (bool, error) {
	s := &a.traceSchema
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.ready || time.Now().Before(s.retry) {
		return s.ready, nil
	}
	// Leave enough time for the original log insert if the migration is blocked.
	migration, cancel := context.WithTimeout(ctx, 500*time.Millisecond)
	defer cancel()
	var exists bool
	err := a.db.QueryRowContext(migration, `SELECT EXISTS (SELECT 1 FROM pg_attribute
		WHERE attrelid='logs'::regclass AND attname='decision_trace' AND NOT attisdropped)`).Scan(&exists)
	if err == nil && !exists {
		_, err = a.db.ExecContext(migration, "ALTER TABLE logs ADD COLUMN IF NOT EXISTS decision_trace jsonb")
	}
	if err != nil {
		s.retry = time.Now().Add(time.Minute)
		return false, err
	}
	s.ready = true
	return true, nil
}
