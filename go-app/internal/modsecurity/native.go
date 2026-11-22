//go:build modsecurity && cgo

package modsecurity

/*
#cgo CXXFLAGS: -std=c++17
#cgo LDFLAGS: -lmodsecurity -lstdc++
#include <stdlib.h>
#include <modsecurity/modsecurity.h>
#include <modsecurity/rules_set.h>
#include <modsecurity/transaction.h>

void spiderwall_set_mode(ModSecurity *, RulesSet *, int);
void spiderwall_rule_ids(Transaction *, char *, size_t);
*/
import "C"

import (
	"errors"
	"fmt"
	"net"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"unsafe"
)

type nativeEngine struct {
	mu     sync.RWMutex
	engine *C.ModSecurity
	rules  *C.RulesSet
}

type nativeTransaction struct {
	engine *nativeEngine
	tx     *C.Transaction
}

func openNative(file, mode string) (Engine, error) {
	engine := &nativeEngine{engine: C.msc_init(), rules: C.msc_create_rules_set()}
	if engine.engine == nil || engine.rules == nil {
		engine.Close()
		return nil, errors.New("unable to allocate ModSecurity engine")
	}
	config := C.CString(file)
	defer C.free(unsafe.Pointer(config))
	var parserError *C.char
	if n := C.msc_rules_add_file(engine.rules, config, &parserError); n <= 0 {
		description := C.GoString(parserError)
		engine.Close()
		return nil, fmt.Errorf("load ModSecurity rules: %s", description)
	}
	var detect C.int
	if mode == "detect" {
		detect = 1
	}
	C.spiderwall_set_mode(engine.engine, engine.rules, detect)
	return engine, nil
}

func (e *nativeEngine) Close() {
	e.mu.Lock()
	defer e.mu.Unlock()
	if e.rules != nil {
		C.msc_rules_cleanup(e.rules)
		e.rules = nil
	}
	if e.engine != nil {
		C.msc_cleanup(e.engine)
		e.engine = nil
	}
}

func (e *nativeEngine) NewTransaction() (Transaction, error) {
	e.mu.RLock()
	if e.engine == nil {
		e.mu.RUnlock()
		return nil, errors.New("ModSecurity engine is closed")
	}
	tx := C.msc_new_transaction(e.engine, e.rules, nil)
	if tx == nil {
		e.mu.RUnlock()
		return nil, errors.New("allocate ModSecurity transaction")
	}
	return &nativeTransaction{e, tx}, nil
}

func (t *nativeTransaction) Close() {
	if t.tx == nil {
		return
	}
	C.msc_process_logging(t.tx)
	C.msc_transaction_cleanup(t.tx)
	t.tx = nil
	t.engine.mu.RUnlock()
}

func (t *nativeTransaction) aftermath(code C.int, phase string) (Verdict, error) {
	var ids [128]C.char
	C.spiderwall_rule_ids(t.tx, &ids[0], C.size_t(len(ids)))
	verdict := Verdict{RuleIDs: C.GoString(&ids[0])}
	var intervention C.ModSecurityIntervention
	if C.msc_intervention(t.tx, &intervention) != 0 && intervention.disruptive != 0 {
		verdict.Blocked = true
		verdict.Status = int(intervention.status)
		if verdict.Status < 400 || verdict.Status > 599 {
			verdict.Status = http.StatusForbidden
		}
	}
	C.free(unsafe.Pointer(intervention.url))
	C.free(unsafe.Pointer(intervention.log))
	if code != 1 && !verdict.Blocked {
		return verdict, fmt.Errorf("ModSecurity failed during %s", phase)
	}
	return verdict, nil
}

func (t *nativeTransaction) Request(r *http.Request, body []byte, ip string) (Verdict, error) {
	client := C.CString(ip)
	defer C.free(unsafe.Pointer(client))
	server := C.CString("127.0.0.1")
	defer C.free(unsafe.Pointer(server))
	_, remote, _ := net.SplitHostPort(r.RemoteAddr)
	clientPort, _ := strconv.Atoi(remote)
	serverPort := r.URL.Port()
	if _, explicit, err := net.SplitHostPort(r.Host); err == nil {
		serverPort = explicit
	}
	port, _ := strconv.Atoi(serverPort)
	if port == 0 {
		port = 80
		if r.TLS != nil {
			port = 443
		}
	}
	if v, err := t.aftermath(C.msc_process_connection(t.tx, client, C.int(clientPort), server, C.int(port)), "connection"); v.Blocked || err != nil {
		return v, err
	}
	uri, method, proto := C.CString(r.URL.RequestURI()), C.CString(r.Method), C.CString(strings.TrimPrefix(r.Proto, "HTTP/"))
	defer C.free(unsafe.Pointer(uri))
	defer C.free(unsafe.Pointer(method))
	defer C.free(unsafe.Pointer(proto))
	if v, err := t.aftermath(C.msc_process_uri(t.tx, uri, method, proto), "request URI"); v.Blocked || err != nil {
		return v, err
	}
	headers := r.Header.Clone()
	headers.Set("Host", r.Host)
	if r.ContentLength > 0 {
		headers.Set("Content-Length", strconv.FormatInt(r.ContentLength, 10))
	}
	if len(r.TransferEncoding) > 0 {
		headers.Set("Transfer-Encoding", strings.Join(r.TransferEncoding, ", "))
	}
	if err := t.headers(headers, false); err != nil {
		return Verdict{}, err
	}
	if v, err := t.aftermath(C.msc_process_request_headers(t.tx), "request headers"); v.Blocked || err != nil {
		return v, err
	}
	if len(body) > 0 {
		if v, err := t.aftermath(C.msc_append_request_body(t.tx, (*C.uchar)(unsafe.Pointer(unsafe.SliceData(body))), C.size_t(len(body))), "request buffering"); v.Blocked || err != nil {
			return v, err
		}
	}
	return t.aftermath(C.msc_process_request_body(t.tx), "request body")
}

func (t *nativeTransaction) Response(r *http.Response, body []byte) (Verdict, error) {
	if err := t.headers(r.Header, true); err != nil {
		return Verdict{}, err
	}
	proto := C.CString(r.Proto)
	defer C.free(unsafe.Pointer(proto))
	if v, err := t.aftermath(C.msc_process_response_headers(t.tx, C.int(r.StatusCode), proto), "response headers"); v.Blocked || err != nil {
		return v, err
	}
	if len(body) > 0 {
		if v, err := t.aftermath(C.msc_append_response_body(t.tx, (*C.uchar)(unsafe.Pointer(unsafe.SliceData(body))), C.size_t(len(body))), "response buffering"); v.Blocked || err != nil {
			return v, err
		}
	}
	return t.aftermath(C.msc_process_response_body(t.tx), "response body")
}

func (t *nativeTransaction) headers(headers http.Header, response bool) error {
	for name, values := range headers {
		for _, value := range values {
			namePtr := (*C.uchar)(unsafe.Pointer(unsafe.StringData(name)))
			valuePtr := (*C.uchar)(unsafe.Pointer(unsafe.StringData(value)))
			// The native string constructor needs a non-null pointer for an empty header.
			if value == "" {
				valuePtr = (*C.uchar)(unsafe.Pointer(unsafe.StringData("\x00")))
			}
			var code C.int
			if response {
				code = C.msc_add_n_response_header(t.tx, namePtr, C.size_t(len(name)), valuePtr, C.size_t(len(value)))
			} else {
				code = C.msc_add_n_request_header(t.tx, namePtr, C.size_t(len(name)), valuePtr, C.size_t(len(value)))
			}
			if code != 1 {
				return errors.New("ModSecurity could not inspect HTTP headers")
			}
		}
	}
	return nil
}
