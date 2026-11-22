//go:build !modsecurity || !cgo

package modsecurity

import "errors"

func openNative(string, string) (Engine, error) {
	return nil, errors.New("ModSecurity requires a CGO_ENABLED=1 build with -tags modsecurity")
}
