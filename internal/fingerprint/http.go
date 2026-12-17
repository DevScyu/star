package fingerprint

import (
	"slices"
	"strings"
)

type Header struct {
	Name  string
	Value string
}

type Request struct {
	IP          string
	Headers     []Header
	TLS         *TLS
	Trustworthy bool
}

func ParseHeaders(raw []byte) []Header {
	headers := []Header{}
	for line := range strings.SplitSeq(string(raw), "\n") {
		name, value, found := strings.Cut(strings.TrimRight(line, "\r"), ":")
		if !found || strings.TrimSpace(name) == "" {
			continue
		}

		headers = append(headers, Header{
			Name:  strings.ToLower(strings.TrimSpace(name)),
			Value: strings.TrimSpace(value),
		})
	}

	return headers
}

func (r Request) Header(name string) string {
	for _, header := range r.Headers {
		if header.Name == name {
			return header.Value
		}
	}

	return ""
}

func (r Request) Has(name string) bool {
	return slices.ContainsFunc(r.Headers, func(header Header) bool {
		return header.Name == name
	})
}

func volatileHeader(name string) bool {
	prefixes := []string{"x-", "cf-"}
	names := []string{
		"cookie",
		"authorization",
		"cache-control",
		"pragma",
		"forwarded",
		"via",
		"cdn-loop",
		"true-client-ip",
		"content-length",
	}

	return slices.Contains(names, name) || slices.ContainsFunc(prefixes, func(prefix string) bool {
		return strings.HasPrefix(name, prefix)
	})
}

func httpSignal(request Request) map[string]any {
	order := []string{}
	hints := map[string]string{}

	for _, header := range request.Headers {
		if strings.HasPrefix(header.Name, "sec-ch-") {
			hints[header.Name] = header.Value
		}

		if !volatileHeader(header.Name) {
			order = append(order, header.Name)
		}
	}

	return map[string]any{
		"user_agent":      request.Header("user-agent"),
		"accept_language": request.Header("accept-language"),
		"accept_encoding": request.Header("accept-encoding"),
		"client_hints":    hints,
		"order":           order,
	}
}
