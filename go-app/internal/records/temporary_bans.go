package records

import "strconv"

func TemporaryBanPrefix(domainID int64) string {
	return "spiderwall:auto-block:" + strconv.FormatInt(domainID, 10) + ":"
}
