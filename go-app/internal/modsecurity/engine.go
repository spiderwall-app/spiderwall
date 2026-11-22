package modsecurity

import (
	"errors"
	"fmt"
	"net/http"
	"strings"
)

type Verdict struct {
	Blocked bool
	Status  int
	RuleIDs string
}

type Engine interface {
	NewTransaction() (Transaction, error)
	Close()
}

type Transaction interface {
	Request(*http.Request, []byte, string) (Verdict, error)
	Response(*http.Response, []byte) (Verdict, error)
	Close()
}

func Open(file, mode string) (Engine, error) {
	switch mode {
	case "", "off":
		return nil, nil
	case "enforce", "detect":
		if strings.TrimSpace(file) == "" {
			return nil, errors.New("MODSEC_CONFIG is required when ModSecurity is enabled")
		}
		return openNative(file, mode)
	default:
		return nil, fmt.Errorf("invalid MODSEC_MODE %q", mode)
	}
}
