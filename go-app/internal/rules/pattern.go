package rules

import (
	"fmt"
	"regexp"
	"strings"
)

func Compile(pattern string) (*regexp.Regexp, error) {
	flags := "i"
	if end := strings.LastIndex(pattern, "/"); strings.HasPrefix(pattern, "/") && end > 0 {
		flags = ""
		for _, flag := range pattern[end+1:] {
			switch flag {
			case 'i', 'm', 's':
				flags += string(flag)
			case 'g', 'u':
			default:
				return nil, fmt.Errorf("unsupported regex flag %c", flag)
			}
		}
		pattern = pattern[1:end]
	}
	if flags != "" {
		pattern = "(?" + flags + ")" + pattern
	}
	return regexp.Compile(pattern)
}
