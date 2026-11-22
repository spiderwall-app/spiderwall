package gateway

import (
	"encoding/csv"
	"fmt"
	"io"
	"net/netip"
	"os"
	"strings"
)

type countryNetworks map[netip.Prefix]string

func loadCountryNetworks(filename string) (countryNetworks, error) {
	if filename == "" {
		return nil, nil
	}
	file, err := os.Open(filename)
	if err != nil {
		return nil, err
	}
	defer file.Close()
	return readCountryNetworks(file)
}

func readCountryNetworks(input io.Reader) (countryNetworks, error) {
	reader := csv.NewReader(input)
	reader.FieldsPerRecord = 2
	header, err := reader.Read()
	if err != nil || header[0] != "network" || header[1] != "country" {
		return nil, fmt.Errorf("country database needs network,country CSV columns")
	}
	networks := make(countryNetworks)
	for line := 2; ; line++ {
		row, err := reader.Read()
		if err == io.EOF {
			return networks, nil
		}
		if err != nil {
			return nil, err
		}
		prefix, err := netip.ParsePrefix(strings.TrimSpace(row[0]))
		code := countryCode(row[1])
		if err != nil || prefix.Addr().Is4In6() || len(code) != 2 || strings.Trim(code, "ABCDEFGHIJKLMNOPQRSTUVWXYZ") != "" {
			return nil, fmt.Errorf("invalid network or country code on CSV row %d", line)
		}
		prefix = prefix.Masked()
		if previous, ok := networks[prefix]; ok && previous != code {
			return nil, fmt.Errorf("conflicting country codes on CSV row %d", line)
		}
		networks[prefix] = code
	}
}

func (networks countryNetworks) lookup(ip string) string {
	if len(networks) == 0 {
		return ""
	}
	address, err := netip.ParseAddr(ip)
	if err != nil {
		return ""
	}
	address = address.Unmap()
	for bits := address.BitLen(); bits >= 0; bits-- {
		if code := networks[netip.PrefixFrom(address, bits).Masked()]; code != "" {
			return code
		}
	}
	return ""
}
