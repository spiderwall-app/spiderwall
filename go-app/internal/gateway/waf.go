package gateway

import (
	"bytes"
	"context"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"math"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"

	"spiderwall/app/internal/predictor"
	wafrules "spiderwall/app/internal/rules"
)

type rule struct {
	Name    string
	Pattern string
	Score   int
	Enabled bool
}

type decision struct {
	action string
	reason string
	score  int
}

var (
	sqlTokens   = regexp.MustCompile(`\b(union|select|insert|drop|delete|update)\b`)
	xssTokens   = regexp.MustCompile(`\b(script|onerror|onload)\b|\bjavascript:`)
	encoded     = regexp.MustCompile(`%[0-9a-f]{2}`)
	percentByte = regexp.MustCompile(`%[0-9a-fA-F]{2}`)
	traversal   = regexp.MustCompile(`\.\.[/\\]`)
)

func (a *app) rules(ctx context.Context) ([]rule, error) {
	rows, err := a.db.QueryContext(ctx, `SELECT r.name,r.pattern,r.score,r.enabled
		FROM rule_engine_rule r JOIN rule_engine_rulegroup g ON g.id=r.group_id
		WHERE r.enabled AND g.enabled ORDER BY r.id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var rules []rule
	for rows.Next() {
		var rule rule
		if err := rows.Scan(&rule.Name, &rule.Pattern, &rule.Score, &rule.Enabled); err != nil {
			return nil, err
		}
		rules = append(rules, rule)
	}
	return rules, rows.Err()
}

// Check every encoding field because downstream HTTP servers can combine them.
func identityContentEncoding(headers http.Header) bool {
	for _, value := range headers.Values("Content-Encoding") {
		for _, encoding := range strings.Split(value, ",") {
			if !strings.EqualFold(strings.TrimSpace(encoding), "identity") {
				return false
			}
		}
	}
	return true
}

func normalize(input string) string {
	decoded := input
	for i := 0; i < 3; i++ {
		value := percentByte.ReplaceAllStringFunc(decoded, func(encoded string) string {
			byteValue, _ := hex.DecodeString(encoded[1:])
			return string(byteValue)
		})
		if value == decoded {
			break
		}
		decoded = value
	}
	return strings.ToLower(strings.Join(strings.Fields(strings.ToValidUTF8(decoded, "\uFFFD")), " "))
}

func entropy(input string) float64 {
	counts := make(map[rune]int)
	length := 0
	for _, ch := range input {
		counts[ch]++
		length++
	}
	var result float64
	for _, n := range counts {
		p := float64(n) / float64(length)
		result -= p * math.Log2(p)
	}
	return result
}

type compiledRule struct {
	name    string
	score   int
	pattern *regexp.Regexp
}

var ruleSnapshot struct {
	sync.Mutex
	source   []rule
	compiled []compiledRule
	err      error
}

func compileRules(rules []rule) ([]compiledRule, error) {
	ruleSnapshot.Lock()
	defer ruleSnapshot.Unlock()
	same := len(rules) == len(ruleSnapshot.source)
	if same {
		for i, item := range rules {
			if item != ruleSnapshot.source[i] {
				same = false
				break
			}
		}
	}
	if same {
		return ruleSnapshot.compiled, ruleSnapshot.err
	}
	var compiled []compiledRule
	var invalid error
	for _, item := range rules {
		if !item.Enabled || item.Pattern == "" {
			continue
		}
		pattern, err := wafrules.Compile(item.Pattern)
		if err != nil {
			invalid = fmt.Errorf("rule %q: %w", item.Name, err)
			break
		}
		compiled = append(compiled, compiledRule{item.Name, item.Score, pattern})
	}
	ruleSnapshot.source, ruleSnapshot.compiled, ruleSnapshot.err = rules, compiled, invalid
	return compiled, invalid
}

func inspect(r *http.Request, content string, rules []rule, settings policy) decision {
	var raw bytes.Buffer
	encoder := json.NewEncoder(&raw)
	encoder.SetEscapeHTML(false)
	_ = encoder.Encode(struct {
		Method  string         `json:"method"`
		URL     string         `json:"url"`
		Content string         `json:"content"`
		Headers map[string]any `json:"headers"`
	}{r.Method, r.URL.RequestURI(), content, map[string]any{
		"host": r.Host, "user_agent": r.UserAgent(), "accept": r.Header.Get("Accept"),
		"content_type": r.Header.Get("Content-Type"), "content_length": fmt.Sprintf("Content-Length: %d", max(r.ContentLength, 0)),
		"cookie": r.Header.Get("Cookie"),
	}})
	input := normalize(raw.String())
	score := 0
	var reasons []string
	add := func(points int, reason string) { score += points; reasons = append(reasons, reason) }
	if n := len(sqlTokens.FindAllStringIndex(input, -1)); settings.sql && n > 0 {
		add(40+n*10, "SQL_BEHAVIOR")
	}
	if n := len(xssTokens.FindAllStringIndex(input, -1)); settings.xss && n > 0 {
		add(40+n*10, "XSS_BEHAVIOR")
	}
	if len(encoded.FindAllStringIndex(input, 4)) > 3 {
		add(25, "ENCODING_ABUSE")
	}
	if traversal.MatchString(input) {
		add(50, "PATH_TRAVERSAL")
	}
	if len(input) > 40 && entropy(input) > 5.8 {
		add(20, "HIGH_ENTROPY_PAYLOAD")
	}
	compiled, err := compileRules(rules)
	if err != nil {
		return decision{"error", err.Error(), 0}
	}
	for _, item := range compiled {
		if item.pattern.MatchString(input) {
			add(item.score, item.name)
		}
	}
	action := "allow"
	if score >= settings.block {
		action = "block"
	} else if score >= settings.challenge {
		action = "challenge"
	}
	return decision{action, strings.Join(reasons, ","), score}
}

func (a *app) predict(ctx context.Context, input predictor.Input) (predictor.Result, error) {
	version, err := predictor.ActiveVersion(ctx, a.db)
	if err != nil {
		return predictor.Result{}, err
	}
	return predictor.Predict(version, input)
}

func (a *app) isAttack(r *http.Request, content string, trace *decisionTrace) bool {
	start := time.Now()
	defer a.metrics.xgboost.observe(start)
	result, err := a.predict(r.Context(), predictor.Input{
		Method: r.Method, Content: content, UserAgent: r.UserAgent(), Accept: r.Header.Get("Accept"),
		Cookie: r.Header.Get("Cookie"), ContentType: r.Header.Get("Content-Type"),
	})
	if err != nil {
		log.Printf("prediction: %v", err)
		trace.add("xgboost", "error", "")
		return false
	}
	block := predictionBlocks(result.Prediction)
	outcome := "keep_challenge"
	if block {
		outcome = "block"
	}
	*trace = append(*trace, decisionStep{Stage: "xgboost", Outcome: outcome, Model: result.ModelVersion, Detail: result.Prediction})
	return block
}

// Class numbers are assigned by the label encoder and vary between model
// versions. Only labels that explicitly identify an attack promote a challenge.
func predictionBlocks(label string) bool {
	switch strings.ToUpper(strings.TrimSpace(label)) {
	case "1", "ATTACK", "BLOCK", "BLOCKED", "BLACKLIST", "THREAT_INTELLIGENCE":
		return true
	default:
		return false
	}
}
