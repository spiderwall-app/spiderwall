package predictor

import (
	"encoding/json"
	"math"
	"os"
	"testing"
)

func TestPythonParity(t *testing.T) {
	raw, err := os.ReadFile("testdata/parity.json")
	if err != nil {
		t.Fatal(err)
	}
	var cases []struct {
		Input  Input
		Output Result
	}
	if err := json.Unmarshal(raw, &cases); err != nil {
		t.Fatal(err)
	}
	for i, tc := range cases {
		got, err := Predict(tc.Output.ModelVersion, tc.Input)
		if err != nil {
			t.Fatal(err)
		}
		if got.Success != tc.Output.Success || got.Prediction != tc.Output.Prediction || got.IsAttack != tc.Output.IsAttack ||
			got.ModelVersion != tc.Output.ModelVersion || math.Abs(got.Confidence-tc.Output.Confidence) > 1e-5 {
			t.Errorf("case %d: got %+v, want %+v", i, got, tc.Output)
		}
	}
}

func TestUnavailableVersion(t *testing.T) {
	if _, err := Predict(999, Input{Method: "GET"}); err == nil {
		t.Fatal("expected unavailable model version")
	}
}
