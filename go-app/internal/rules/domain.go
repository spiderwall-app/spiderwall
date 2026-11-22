package rules

import (
	"fmt"
	"net/http"
	"net/netip"
	"path"
	"strings"
)

type DomainRule struct {
	Name    string        `json:"name"`
	Enabled bool          `json:"enabled"`
	Action  string        `json:"action"`
	Groups  [][]Condition `json:"groups"`
}

type Condition struct {
	Field    string `json:"field"`
	Operator string `json:"operator"`
	Value    string `json:"value"`
}

func NormalizeDomainRules(items []DomainRule) error {
	if items == nil || len(items) > 50 {
		return fmt.Errorf("submit a list of up to 50 rules")
	}
	for i := range items {
		item := &items[i]
		item.Name = strings.TrimSpace(item.Name)
		if item.Name == "" || len(item.Name) > 80 {
			return fmt.Errorf("rule %d needs a name of up to 80 bytes", i+1)
		}
		switch item.Action {
		case "block", "challenge", "continue":
		default:
			return fmt.Errorf("rule %d has an invalid action", i+1)
		}
		if len(item.Groups) == 0 || len(item.Groups) > 8 {
			return fmt.Errorf("rule %d needs one to eight condition groups", i+1)
		}
		for _, group := range item.Groups {
			if len(group) == 0 || len(group) > 8 {
				return fmt.Errorf("rule %d needs one to eight conditions per group", i+1)
			}
			for j := range group {
				c := &group[j]
				c.Value = strings.TrimSpace(c.Value)
				switch {
				case c.Field == "path" && (c.Operator == "equals" || c.Operator == "starts_with"):
					if !strings.HasPrefix(c.Value, "/") || len(c.Value) > 512 || strings.ContainsAny(c.Value, "?#\\\r\n\x00") {
						return fmt.Errorf("rule %d requires a route path starting with /", i+1)
					}
					c.Value = path.Clean(c.Value)
				case c.Field == "ip" && c.Operator == "in":
					if addr, err := netip.ParseAddr(c.Value); err == nil && addr.Zone() == "" {
						addr = addr.Unmap()
						c.Value = netip.PrefixFrom(addr, addr.BitLen()).String()
					}
					prefix, err := netip.ParsePrefix(c.Value)
					if err != nil || prefix.Addr().Is4In6() {
						return fmt.Errorf("rule %d needs a valid IP address or CIDR", i+1)
					}
					c.Value = prefix.Masked().String()
				case c.Field == "method" && c.Operator == "equals":
					c.Value = strings.ToUpper(c.Value)
					if c.Value == "" || len(c.Value) > 32 || strings.Trim(c.Value, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&'*+-.^_`|~") != "" {
						return fmt.Errorf("rule %d needs a valid HTTP method", i+1)
					}
				default:
					return fmt.Errorf("rule %d has an invalid condition", i+1)
				}
			}
		}
	}
	return nil
}

func MatchDomainRule(items []DomainRule, r *http.Request, ip string) *DomainRule {
	addr, _ := netip.ParseAddr(ip)
	requestPath := path.Clean(r.URL.Path)
	for i := range items {
		item := &items[i]
		if !item.Enabled {
			continue
		}
		for _, group := range item.Groups {
			matched := len(group) > 0
			for _, c := range group {
				switch c.Field {
				case "path":
					matched = matched && (requestPath == c.Value ||
						c.Operator == "starts_with" && strings.HasPrefix(requestPath, strings.TrimSuffix(c.Value, "/")+"/"))
				case "ip":
					prefix, err := netip.ParsePrefix(c.Value)
					matched = matched && err == nil && prefix.Contains(addr.Unmap())
				case "method":
					matched = matched && r.Method == c.Value
				default:
					matched = false
				}
				if !matched {
					break
				}
			}
			if matched {
				return item
			}
		}
	}
	return nil
}
