package predictor

import (
	"compress/gzip"
	"embed"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"os"
	"path/filepath"
	"strings"
	"sync"
)

//go:embed models/*.json.gz
var artifacts embed.FS

type Input struct {
	Method      string `json:"method"`
	ContentType string `json:"content_type"`
	UserAgent   string `json:"user_agent"`
	Content     string `json:"content"`
	Cookie      string `json:"cookie"`
	Accept      string `json:"accept"`
}

type Result struct {
	Success      bool    `json:"success"`
	Prediction   string  `json:"prediction"`
	IsAttack     bool    `json:"is_attack"`
	Confidence   float64 `json:"confidence"`
	ModelVersion int     `json:"model_version"`
}

type model struct {
	Binary      bool
	Labels      []string
	Base        []float32
	Features    int
	Sparse      bool
	Categorical []category
	Text        []textVector
	Numeric     []numeric
	Trees       []tree
}

type category struct {
	Field  string
	Offset int
	Values []string
}

type textVector struct {
	Field  string
	Offset int
	Terms  []string
	IDF    []float64
	index  map[string]int
}

type numeric struct {
	Field       string
	Index       int
	Mean, Scale float64
}

type tree struct {
	Group       int
	Left, Right []int
	DefaultLeft []bool `json:"default_left"`
	Index       []int
	Value       []float32
}

var models sync.Map

func load(version int) (*model, error) {
	if cached, ok := models.Load(version); ok {
		return cached.(*model), nil
	}
	file, err := openArtifact(version)
	if err != nil {
		return nil, fmt.Errorf("prediction model version %d is unavailable: %w", version, err)
	}
	defer file.Close()
	m, err := decodeModel(file)
	if err != nil {
		return nil, err
	}
	for i := range m.Text {
		vector := &m.Text[i]
		vector.index = make(map[string]int, len(vector.Terms))
		for index, term := range vector.Terms {
			vector.index[term] = index
		}
	}
	cached, _ := models.LoadOrStore(version, m)
	return cached.(*model), nil
}

// ValidateFile checks a staged artifact before it is published.
func ValidateFile(path string) error {
	file, err := os.Open(path)
	if err != nil {
		return err
	}
	defer file.Close()
	_, err = decodeModel(file)
	return err
}

// Available checks that the predictor can open and decode a published version.
func Available(version int) error {
	file, err := openArtifact(version)
	if err != nil {
		return err
	}
	defer file.Close()
	_, err = decodeModel(file)
	return err
}

func decodeModel(file io.Reader) (*model, error) {
	reader, err := gzip.NewReader(file)
	if err != nil {
		return nil, err
	}
	defer reader.Close()
	var m model
	if err := json.NewDecoder(io.LimitReader(reader, 64<<20)).Decode(&m); err != nil {
		return nil, err
	}
	if err := m.validate(); err != nil {
		return nil, err
	}
	return &m, nil
}

func openArtifact(version int) (io.ReadCloser, error) {
	name := fmt.Sprintf("model_v%d_waf.json.gz", version)
	for _, key := range []string{"GO_MODEL_EXPORT_DIR", "GO_LEGACY_MODEL_EXPORT_DIR"} {
		dir := os.Getenv(key)
		if dir == "" {
			continue
		}
		file, err := os.Open(filepath.Join(dir, name))
		if err == nil || !os.IsNotExist(err) {
			return file, err
		}
	}
	return artifacts.Open("models/" + name)
}

func (m *model) validate() error {
	if len(m.Labels) < 2 || m.Features <= 0 || m.Features > 100000 ||
		(m.Binary && (len(m.Labels) != 2 || len(m.Base) != 1)) ||
		(!m.Binary && len(m.Base) != len(m.Labels)) {
		return fmt.Errorf("invalid model dimensions")
	}
	fits := func(offset, size int) bool {
		return offset >= 0 && offset < m.Features && size > 0 && size <= m.Features-offset
	}
	for _, field := range m.Categorical {
		if !fits(field.Offset, len(field.Values)) {
			return fmt.Errorf("invalid categorical feature offsets")
		}
	}
	for _, field := range m.Text {
		if !fits(field.Offset, len(field.Terms)) || len(field.Terms) != len(field.IDF) {
			return fmt.Errorf("invalid TF-IDF feature offsets")
		}
	}
	for _, field := range m.Numeric {
		if !fits(field.Index, 1) || field.Scale <= 0 {
			return fmt.Errorf("invalid numeric feature")
		}
	}
	for _, t := range m.Trees {
		nodes := len(t.Left)
		if nodes == 0 || t.Group < 0 || t.Group >= len(m.Base) || len(t.Right) != nodes ||
			len(t.DefaultLeft) != nodes || len(t.Index) != nodes || len(t.Value) != nodes {
			return fmt.Errorf("invalid model tree")
		}
		for node, left := range t.Left {
			if left != -1 && (left <= node || left >= nodes || t.Right[node] <= node ||
				t.Right[node] >= nodes || !fits(t.Index[node], 1)) {
				return fmt.Errorf("invalid model tree split")
			}
		}
	}
	return nil
}

func Predict(version int, input Input) (Result, error) {
	m, err := load(version)
	if err != nil {
		return Result{}, err
	}
	features := m.transform(input)
	margins := append([]float32(nil), m.Base...)
	for _, tree := range m.Trees {
		node := 0
		for tree.Left[node] != -1 {
			feature := features[tree.Index[node]]
			left := feature < tree.Value[node]
			if feature == 0 && m.Sparse {
				left = tree.DefaultLeft[node]
			}
			if left {
				node = tree.Left[node]
			} else {
				node = tree.Right[node]
			}
		}
		margins[tree.Group] += tree.Value[node]
	}
	if m.Binary {
		probability := 1 / (1 + math.Exp(-float64(margins[0])))
		if probability > 0.5 {
			return Result{true, m.Labels[1], true, probability, version}, nil
		}
		return Result{true, m.Labels[0], false, 1 - probability, version}, nil
	}
	best := 0
	for i, margin := range margins {
		if margin > margins[best] {
			best = i
		}
	}
	var sum float64
	for _, margin := range margins {
		sum += math.Exp(float64(margin - margins[best]))
	}
	return Result{true, m.Labels[best], best != 0, 1 / sum, version}, nil
}

func (m *model) transform(input Input) []float32 {
	content, userAgent := normalize(input.Content), normalize(input.UserAgent)
	text := map[string]string{
		"method": strings.TrimSpace(input.Method), "content_type": strings.TrimSpace(input.ContentType),
		"content": content, "user_agent": userAgent, "cookie": strings.TrimSpace(input.Cookie), "accept": strings.TrimSpace(input.Accept),
	}
	values := numericFeatures(content)
	features := make([]float32, m.Features)
	for _, field := range m.Categorical {
		for index, value := range field.Values {
			if value == text[field.Field] {
				features[field.Offset+index] = 1
				break
			}
		}
	}
	for _, vector := range m.Text {
		vector.transform(features, text[vector.Field])
	}
	for _, field := range m.Numeric {
		features[field.Index] = float32((float64(values[field.Field]) - field.Mean) / field.Scale)
	}
	return features
}

func (v textVector) transform(features []float32, input string) {
	counts := make(map[int]int)
	var previous string
	for _, token := range tokens(input) {
		if index, ok := v.index[token]; ok {
			counts[index]++
		}
		if previous != "" {
			if index, ok := v.index[previous+" "+token]; ok {
				counts[index]++
			}
		}
		previous = token
	}
	var sum float64
	for index, count := range counts {
		value := float64(count) * v.IDF[index]
		sum += value * value
	}
	if sum == 0 {
		return
	}
	norm := math.Sqrt(sum)
	for index, count := range counts {
		features[v.Offset+index] = float32(float64(count) * v.IDF[index] / norm)
	}
}
