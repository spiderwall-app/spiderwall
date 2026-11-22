package predictor

import (
	"regexp"
	"strings"
	"unicode"
	"unicode/utf8"
)

var (
	percentByte = regexp.MustCompile(`%([0-9a-fA-F]{2})`)
	comment     = regexp.MustCompile(`/\*.*?\*/`)
	sql         = regexp.MustCompile(`select|union|insert|delete|drop|update|from|where|sleep|benchmark`)
	xss         = regexp.MustCompile(`script|alert|iframe|onerror|onload`)
	traversal   = regexp.MustCompile(`\.\./`)
	special     = regexp.MustCompile(`[<>"'();{}]`)
)

func hexDigit(ch byte) byte {
	if ch >= '0' && ch <= '9' {
		return ch - '0'
	}
	return (ch | 32) - 'a' + 10
}

func normalize(text string) string {
	text = percentByte.ReplaceAllStringFunc(strings.TrimSpace(text), func(match string) string {
		return string([]byte{hexDigit(match[1])<<4 | hexDigit(match[2])})
	})
	text = strings.ToValidUTF8(text, "\uFFFD")
	text = comment.ReplaceAllString(strings.ToLower(text), " ")
	return strings.Join(strings.Fields(text), " ")
}

func tokens(text string) []string {
	var tokens []string
	for _, word := range strings.FieldsFunc(strings.ToLower(text), func(r rune) bool {
		return r != '_' && !unicode.IsLetter(r) && !unicode.IsNumber(r)
	}) {
		if utf8.RuneCountInString(word) >= 2 {
			tokens = append(tokens, word)
		}
	}
	return tokens
}

// ContentFeatures returns counts suitable for storing without the input text.
func ContentFeatures(content string) map[string]int {
	return numericFeatures(normalize(content))
}

func numericFeatures(content string) map[string]int {
	length := utf8.RuneCountInString(content)
	return map[string]int{
		"length": length, "payload_length": length,
		"sql_keyword_count":  len(sql.FindAllStringIndex(content, -1)),
		"xss_keyword_count":  len(xss.FindAllStringIndex(content, -1)),
		"traversal_count":    len(traversal.FindAllStringIndex(content, -1)),
		"special_char_count": len(special.FindAllStringIndex(content, -1)),
		"encoded_char_count": len(percentByte.FindAllStringIndex(content, -1)),
	}
}
