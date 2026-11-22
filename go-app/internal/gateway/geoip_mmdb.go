package gateway

import (
	"net"

	"github.com/oschwald/maxminddb-golang"
)

type countryDatabase struct {
	*maxminddb.Reader
}

func openCountryDatabase(path string) (*countryDatabase, error) {
	if path == "" {
		return nil, nil
	}
	db, err := maxminddb.Open(path)
	if err != nil {
		return nil, err
	}
	return &countryDatabase{db}, nil
}

func (db *countryDatabase) country(ip string) (string, error) {
	if db == nil {
		return "", nil
	}
	var record struct {
		Country struct {
			Code string `maxminddb:"iso_code"`
		} `maxminddb:"country"`
	}
	err := db.Lookup(net.ParseIP(ip), &record)
	return record.Country.Code, err
}
