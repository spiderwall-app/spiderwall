package api

import (
	"strings"
	"testing"

	"github.com/miekg/dns"
)

func TestDNSRecordValidationAndExport(t *testing.T) {
	const zone = "example.com."
	for _, record := range []dnsRecord{
		{Name: "@", Type: "A", Value: "203.0.113.10", TTL: 300},
		{Name: "@", Type: "AAAA", Value: "2001:db8::1", TTL: 300},
		{Name: "@", Type: "MX", Value: "10 mail.example.net", TTL: 300},
		{Name: "_dmarc", Type: "TXT", Value: `quote" and \ text; not a comment` + strings.Repeat("a", 255), TTL: 300},
		{Name: "@", Type: "CAA", Value: "0 issue letsencrypt.org", TTL: 300},
		{Name: "_https._tcp", Type: "SRV", Value: "10 5 443 www.example.net.", TTL: 300},
	} {
		if err := record.normalize(zone); err != nil {
			t.Fatalf("%s: %v", record.Type, err)
		}
		if _, err := dns.NewRR(record.zoneLine()); err != nil {
			t.Fatalf("%s zone export: %v", record.Type, err)
		}
	}
	for _, record := range []dnsRecord{
		{Name: "@", Type: "CNAME", Value: "other.example.net.", TTL: 300},
		{Name: "outside.example.org.", Type: "A", Value: "203.0.113.10", TTL: 300},
		{Name: "@", Type: "A", Value: "2001:db8::1", TTL: 300},
		{Name: "@", Type: "TXT", Value: "line\nA 192.0.2.1", TTL: 300},
	} {
		if err := record.normalize(zone); err == nil {
			t.Fatalf("invalid record accepted: %+v", record)
		}
	}
}
