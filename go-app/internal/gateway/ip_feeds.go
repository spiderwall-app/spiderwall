package gateway

import (
	"bufio"
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/netip"
	"net/url"
	"strings"
	"sync/atomic"
	"time"
)

type prefixSet map[int]map[netip.Prefix]struct{}

type reputationFeeds struct {
	urls   []*url.URL
	client *http.Client
	active atomic.Pointer[[]prefixSet]
}

func newReputationFeeds(config string) (*reputationFeeds, error) {
	if config == "" {
		return nil, nil
	}
	f := &reputationFeeds{client: &http.Client{
		Timeout: 10 * time.Second, Transport: originTransport(""),
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}
	for _, entry := range strings.Split(config, ",") {
		target, err := url.Parse(strings.TrimSpace(entry))
		if err != nil || target.Scheme != "https" || target.Hostname() == "" || target.User != nil || target.Fragment != "" {
			return nil, fmt.Errorf("WAF_IP_FEEDS accepts only HTTPS URLs without credentials or fragments")
		}
		f.urls = append(f.urls, target)
	}
	if len(f.urls) > 8 {
		return nil, fmt.Errorf("WAF_IP_FEEDS supports up to eight URLs")
	}
	return f, nil
}

func parseIPFeed(raw []byte) (prefixSet, error) {
	result := make(prefixSet)
	s := bufio.NewScanner(bytes.NewReader(raw))
	for line := 1; s.Scan(); line++ {
		value, _, _ := strings.Cut(s.Text(), "#")
		value = strings.TrimSpace(value)
		if value == "" {
			continue
		}
		prefix, err := netip.ParsePrefix(value)
		if addr, ipErr := netip.ParseAddr(value); ipErr == nil && addr.Zone() == "" {
			addr = addr.Unmap()
			prefix, err = netip.PrefixFrom(addr, addr.BitLen()), nil
		}
		if err != nil || prefix.Bits() == 0 || prefix.Addr().Is4In6() {
			return nil, fmt.Errorf("invalid IP or CIDR on line %d", line)
		}
		bits := prefix.Bits()
		if result[bits] == nil {
			result[bits] = make(map[netip.Prefix]struct{})
		}
		result[bits][prefix.Masked()] = struct{}{}
	}
	return result, s.Err()
}

func (f *reputationFeeds) download(ctx context.Context, target *url.URL) (prefixSet, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target.String(), nil)
	if err != nil {
		return nil, err
	}
	resp, err := f.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("unexpected feed status %d", resp.StatusCode)
	}
	const maxSize = 4 << 20
	raw, err := io.ReadAll(io.LimitReader(resp.Body, maxSize+1))
	if err != nil {
		return nil, err
	}
	if len(raw) > maxSize {
		return nil, fmt.Errorf("IP reputation feed exceeds 4 MiB")
	}
	return parseIPFeed(raw)
}

func (f *reputationFeeds) run(ctx context.Context) {
	ticker := time.NewTicker(15 * time.Minute)
	defer ticker.Stop()
	for {
		if ctx.Err() != nil {
			return
		}
		next := make([]prefixSet, len(f.urls))
		if previous := f.active.Load(); previous != nil {
			copy(next, *previous)
		}
		for i, target := range f.urls {
			entries, err := f.download(ctx, target)
			if err != nil {
				var requestError *url.Error
				if errors.As(err, &requestError) {
					err = requestError.Err
				}
				log.Printf("IP reputation feed %d (%s): %v", i+1, target.Hostname(), err)
				continue
			}
			next[i] = entries
		}
		f.active.Store(&next)
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

func (f *reputationFeeds) contains(ip string) bool {
	if f == nil {
		return false
	}
	sets := f.active.Load()
	addr, err := netip.ParseAddr(ip)
	if sets == nil || err != nil {
		return false
	}
	addr = addr.Unmap()
	for _, set := range *sets {
		for bits, entries := range set {
			if _, ok := entries[netip.PrefixFrom(addr, bits).Masked()]; ok {
				return true
			}
		}
	}
	return false
}
