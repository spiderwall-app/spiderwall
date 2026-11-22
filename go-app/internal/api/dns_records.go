package api

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"mime"
	"net/http"
	"net/netip"
	"net/url"
	"regexp"
	"strconv"
	"strings"

	"github.com/miekg/dns"
)

const dnsColumns = "id, name, record_type, value, ttl"

var dnsName = regexp.MustCompile(`^(?:\*\.)?([a-z0-9_][a-z0-9_-]*\.)+$`)

type dnsRecord struct {
	ID    int64  `json:"id"`
	Name  string `json:"name"`
	Type  string `json:"type"`
	Value string `json:"value"`
	TTL   uint32 `json:"ttl"`
}

func dnsRoute(path string) (domainID, recordID int64, export bool) {
	parts := strings.Split(strings.Trim(path, "/"), "/")
	if len(parts) < 5 || len(parts) > 6 || strings.Join(parts[:3], "/") != "api/v1/domains" || parts[4] != "dns-records" {
		return 0, 0, false
	}
	id, err := strconv.ParseInt(parts[3], 10, 64)
	if err != nil || id < 1 {
		return 0, 0, false
	}
	if len(parts) == 5 {
		return id, 0, false
	}
	if parts[5] == "export" {
		return id, 0, true
	}
	record, err := strconv.ParseInt(parts[5], 10, 64)
	if err != nil || record < 1 {
		return 0, 0, false
	}
	return id, record, false
}

func validDNSName(name string) bool {
	if !dnsName.MatchString(name) {
		return false
	}
	_, valid := dns.IsDomainName(name)
	return valid
}

func (r *dnsRecord) normalize(zone string) error {
	name := strings.ToLower(strings.TrimSpace(r.Name))
	switch {
	case name == "@":
		name = zone
	case !dns.IsFqdn(name) && !dns.IsSubDomain(zone, dns.Fqdn(name)):
		name += "." + zone
	default:
		name = dns.Fqdn(name)
	}
	if !validDNSName(zone) || !validDNSName(name) || !dns.IsSubDomain(zone, name) {
		return errors.New("Name must be @ or a hostname within this domain.")
	}
	r.Name = name
	r.Type = strings.ToUpper(strings.TrimSpace(r.Type))
	if r.TTL < 60 || r.TTL > 604800 {
		return errors.New("TTL must be between 60 and 604800 seconds.")
	}
	if len(r.Value) > 4096 || len(strings.TrimSpace(r.Value)) == 0 || strings.ContainsAny(r.Value, "\r\n\x00") {
		return errors.New("Enter a record value on a single line, up to 4096 bytes.")
	}

	switch r.Type {
	case "A", "AAAA":
		ip, err := netip.ParseAddr(strings.TrimSpace(r.Value))
		if err != nil || ip.Zone() != "" || ip.Is4In6() || ip.Is4() != (r.Type == "A") {
			return fmt.Errorf("%s requires an IP address of the matching version.", r.Type)
		}
		r.Value = ip.String()
	case "TXT":
		return nil
	case "CNAME", "NS", "PTR", "MX", "SRV":
		fields := strings.Fields(r.Value)
		if len(fields) != map[string]int{"CNAME": 1, "NS": 1, "PTR": 1, "MX": 2, "SRV": 4}[r.Type] {
			return fmt.Errorf("Invalid %s value. Include the target and any required numeric fields.", r.Type)
		}
		for _, field := range fields[:len(fields)-1] {
			if _, err := strconv.ParseUint(field, 10, 16); err != nil {
				return errors.New("Priority, weight and port must be integers between 0 and 65535.")
			}
		}
		target := dns.Fqdn(strings.ToLower(fields[len(fields)-1]))
		if !validDNSName(target) && !(target == "." && (r.Type == "MX" || r.Type == "SRV")) || strings.HasPrefix(target, "*.") {
			return errors.New("Enter a valid fully qualified target hostname.")
		}
		if r.Type == "CNAME" && (name == zone || target == name) {
			return errors.New("A CNAME cannot be used at the zone apex or point to itself.")
		}
		fields[len(fields)-1] = target
		r.Value = strings.Join(fields, " ")
	case "CAA":
		flag, rest, _ := strings.Cut(strings.TrimSpace(r.Value), " ")
		tag, value, ok := strings.Cut(strings.TrimSpace(rest), " ")
		if (flag != "0" && flag != "128") || !ok || len(strings.TrimSpace(value)) == 0 {
			return errors.New("Enter a CAA flag (0 or 128), tag, and value.")
		}
		switch tag {
		case "issue", "issuewild", "iodef":
		default:
			return errors.New("CAA tag must be issue, issuewild or iodef.")
		}
		r.Value = flag + " " + tag + " " + strings.TrimSpace(value)
	default:
		return errors.New("Unsupported DNS record type.")
	}
	return nil
}

func dnsQuoted(value string) string {
	var b strings.Builder
	b.WriteByte('"')
	for i := 0; i < len(value); i++ {
		c := value[i]
		switch {
		case c == '"' || c == '\\':
			b.WriteByte('\\')
			b.WriteByte(c)
		case c < 32 || c > 126:
			fmt.Fprintf(&b, "\\%03d", c)
		default:
			b.WriteByte(c)
		}
	}
	b.WriteByte('"')
	return b.String()
}

func (r dnsRecord) zoneLine() string {
	value := r.Value
	if r.Type == "TXT" {
		chunks := make([]string, 0, (len(value)+254)/255)
		for len(value) > 255 {
			chunks = append(chunks, dnsQuoted(value[:255]))
			value = value[255:]
		}
		value = strings.Join(append(chunks, dnsQuoted(value)), " ")
	} else if r.Type == "CAA" {
		pieces := strings.SplitN(value, " ", 3)
		value = pieces[0] + " " + pieces[1] + " " + dnsQuoted(pieces[2])
	}
	return fmt.Sprintf("%s\t%d\tIN\t%s\t%s", r.Name, r.TTL, r.Type, value)
}

func (a *API) ensureDNSRecords(ctx context.Context) error {
	a.dnsSchema.Lock()
	defer a.dnsSchema.Unlock()
	if a.dnsReady {
		return nil
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.ExecContext(ctx, `SELECT pg_advisory_xact_lock(755231102)`); err != nil {
		return err
	}
	_, err = tx.ExecContext(ctx, `CREATE TABLE IF NOT EXISTS spiderwall_dns_record (
		id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
		domain_id bigint NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
		name text NOT NULL, record_type text NOT NULL, value text NOT NULL,
		ttl integer NOT NULL CHECK (ttl BETWEEN 60 AND 604800)
	);
	CREATE INDEX IF NOT EXISTS spiderwall_dns_record_domain_idx ON spiderwall_dns_record(domain_id, name, record_type)`)
	if err == nil {
		err = tx.Commit()
	}
	a.dnsReady = err == nil
	return err
}

func (a *API) domainDNS(w http.ResponseWriter, req *http.Request, u user, domainID, id int64, export bool) {
	method := req.Method
	read := method == http.MethodGet && id == 0
	write := !export && (method == http.MethodPost && id == 0 || (method == http.MethodPut || method == http.MethodDelete) && id != 0)
	if !read && !write {
		switch {
		case export:
			w.Header().Set("Allow", "GET")
		case id != 0:
			w.Header().Set("Allow", "PUT, DELETE")
		default:
			w.Header().Set("Allow", "GET, POST")
		}
		send(w, 405, map[string]string{"detail": "Method not allowed."})
		return
	}
	if write {
		if origin := req.Header.Get("Origin"); origin != "" {
			target, err := url.Parse(origin)
			_, proto := a.clientIP(req)
			if err != nil || !strings.EqualFold(target.Host, req.Host) || target.Scheme != proto {
				send(w, http.StatusForbidden, map[string]string{"detail": "DNS edits require a same-origin request."})
				return
			}
		}
		if method != http.MethodDelete {
			contentType, _, err := mime.ParseMediaType(req.Header.Get("Content-Type"))
			if err != nil || contentType != "application/json" {
				send(w, http.StatusUnsupportedMediaType, map[string]string{"detail": "Send the DNS record as JSON."})
				return
			}
		}
	}
	ctx := req.Context()
	if domainError(w, a.ensureDNSRecords(ctx)) {
		return
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if domainError(w, err) {
		return
	}
	defer tx.Rollback()
	query := `SELECT name FROM domains WHERE id=$1 AND ($2 OR user_id=$3)`
	if write {
		query += " FOR UPDATE"
	}
	var zone string
	if domainError(w, tx.QueryRowContext(ctx, query, domainID, u.admin(), u.ID).Scan(&zone)) {
		return
	}
	zone = dns.Fqdn(strings.ToLower(zone))
	if read {
		a.listDNS(w, req, tx, domainID, zone, export)
		return
	}

	var record dnsRecord
	if method != http.MethodDelete {
		dec := json.NewDecoder(http.MaxBytesReader(w, req.Body, 32<<10))
		dec.DisallowUnknownFields()
		if dec.Decode(&record) != nil || dec.Decode(new(any)) != io.EOF {
			send(w, 400, map[string]string{"detail": "Invalid DNS record request."})
			return
		}
		if err := record.normalize(zone); err != nil {
			send(w, 400, map[string]string{"detail": err.Error()})
			return
		}
		if _, err := dns.NewRR(record.zoneLine()); err != nil {
			send(w, 400, map[string]string{"detail": "The record value is invalid for this type."})
			return
		}
		var conflict bool
		var count int
		err := tx.QueryRowContext(ctx, `SELECT count(*), COALESCE(bool_or(name=$3 AND
			((record_type=$4 AND (value=$5 OR ttl<>$6)) OR record_type='CNAME' OR $4='CNAME')),false)
			FROM spiderwall_dns_record WHERE domain_id=$1 AND id<>$2`, domainID, id, record.Name, record.Type, record.Value, record.TTL).Scan(&count, &conflict)
		if domainError(w, err) {
			return
		}
		if conflict || count >= 1000 {
			send(w, 409, map[string]string{"detail": "The zone has a conflicting record or reached its 1000-record limit. Records of the same name and type must have the same TTL. A CNAME must stand alone."})
			return
		}
	}
	var status int
	switch method {
	case http.MethodPost:
		err = tx.QueryRowContext(ctx, `INSERT INTO spiderwall_dns_record (domain_id,name,record_type,value,ttl)
			VALUES ($1,$2,$3,$4,$5) RETURNING id`, domainID, record.Name, record.Type, record.Value, record.TTL).Scan(&record.ID)
		status = http.StatusCreated
	case http.MethodPut:
		err = tx.QueryRowContext(ctx, `UPDATE spiderwall_dns_record SET name=$3,record_type=$4,value=$5,ttl=$6
			WHERE domain_id=$1 AND id=$2 RETURNING id`, domainID, id, record.Name, record.Type, record.Value, record.TTL).Scan(&record.ID)
		status = http.StatusOK
	case http.MethodDelete:
		err = tx.QueryRowContext(ctx, `DELETE FROM spiderwall_dns_record WHERE domain_id=$1 AND id=$2 RETURNING id`, domainID, id).Scan(&record.ID)
		status = http.StatusNoContent
	}
	if errors.Is(err, sql.ErrNoRows) {
		send(w, 404, map[string]string{"detail": "DNS record not found."})
		return
	}
	if domainError(w, err) {
		return
	}
	ip, _ := a.clientIP(req)
	if domainError(w, recordAudit(ctx, tx, ip, u, domainID, &domainID, strings.ToLower(method), "DNS records updated", record)) || domainError(w, tx.Commit()) {
		return
	}
	if status == http.StatusNoContent {
		w.WriteHeader(status)
		return
	}
	send(w, status, map[string]any{"data": record})
}

func (a *API) listDNS(w http.ResponseWriter, req *http.Request, tx *sql.Tx, domainID int64, zone string, export bool) {
	rows, err := tx.QueryContext(req.Context(), `SELECT `+dnsColumns+`
		FROM spiderwall_dns_record WHERE domain_id=$1 ORDER BY name,record_type,id`, domainID)
	if domainError(w, err) {
		return
	}
	defer rows.Close()
	records := make([]dnsRecord, 0)
	for rows.Next() {
		var r dnsRecord
		if domainError(w, rows.Scan(&r.ID, &r.Name, &r.Type, &r.Value, &r.TTL)) {
			return
		}
		records = append(records, r)
	}
	if domainError(w, rows.Err()) {
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	if !export {
		send(w, 200, map[string]any{"data": records, "zone": zone})
		return
	}
	if !validDNSName(zone) {
		send(w, 400, map[string]string{"detail": "The domain name is unsuitable for a DNS zone."})
		return
	}
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Header().Set("Content-Disposition", `attachment; filename="spiderwall-records.zone"`)
	fmt.Fprintf(w, "; Spiderwall DNS records for %s\n$ORIGIN %s\n", zone, zone)
	for _, r := range records {
		fmt.Fprintln(w, r.zoneLine())
	}
}
