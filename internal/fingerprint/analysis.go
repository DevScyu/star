package fingerprint

import (
	"slices"
	"strings"

	"github.com/tubblelive/star/internal/useragent"
)

type Risk struct {
	Bot         float64  `json:"bot"`
	Spoofing    float64  `json:"spoofing"`
	AntiDetect  float64  `json:"anti_detect"`
	Findings    []string `json:"findings,omitempty"`
	Protections []string `json:"protections,omitempty"`
	Tor         bool     `json:"tor,omitempty"`
}

func (r Risk) Flagged() bool {
	return r.Bot > 0 || r.Spoofing > 0 || r.AntiDetect > 0 || r.Tor || len(r.Protections) > 0
}

var checks = map[string]float64{
	"webdriver":                0.9,
	"headless_user_agent":      0.9,
	"automation_globals":       0.9,
	"devtools_protocol":        0.4,
	"permissions_mismatch":     0.5,
	"zero_outer_size":          0.4,
	"software_renderer":        0.3,
	"missing_languages":        0.5,
	"missing_plugins":          0.3,
	"missing_chrome_object":    0.4,
	"missing_fetch_metadata":   0.5,
	"missing_accept_language":  0.5,
	"tls_without_alpn":         0.5,
	"native_tampered":          0.8,
	"tostring_tampered":        0.8,
	"illegal_invocation":       0.7,
	"own_properties":           0.7,
	"prototype_chain":          0.6,
	"worker_mismatch":          0.7,
	"iframe_mismatch":          0.6,
	"screen_smaller_window":    0.4,
	"user_agent_mismatch":      0.6,
	"client_hints_mismatch":    0.5,
	"platform_mismatch":        0.6,
	"engine_mismatch":          0.7,
	"gpu_mismatch":             0.5,
	"language_mismatch":        0.3,
	"timezone_offset_mismatch": 0.5,
}

var automationCodes = []string{
	"webdriver",
	"headless_user_agent",
	"automation_globals",
	"devtools_protocol",
	"permissions_mismatch",
	"zero_outer_size",
}

var tamperingCodes = []string{
	"native_tampered",
	"tostring_tampered",
	"illegal_invocation",
	"own_properties",
	"prototype_chain",
	"worker_mismatch",
	"iframe_mismatch",
}

var inconsistencyCodes = []string{
	"screen_smaller_window",
	"timezone_offset_mismatch",
}

var protections = []string{
	"brave",
	"firefox_resist_fingerprinting",
	"canvas_noise",
	"audio_noise",
	"webgl_noise",
}

func score(codes []string) float64 {
	remaining := 1.0
	for _, code := range slices.Compact(slices.Sorted(slices.Values(codes))) {
		remaining *= 1 - checks[code]
	}

	return 1 - remaining
}

func accepted(codes []string, allowed []string) []string {
	return slices.DeleteFunc(append([]string{}, codes...), func(code string) bool {
		return !slices.Contains(allowed, code)
	})
}

func expectedEngine(browser useragent.Browser) string {
	switch browser {
	case useragent.BrowserChrome, useragent.BrowserEdge, useragent.BrowserOpera, useragent.BrowserVivaldi, useragent.BrowserSamsung, useragent.BrowserYandex:
		return "v8"
	case useragent.BrowserFirefox:
		return "spidermonkey"
	case useragent.BrowserSafari:
		return "javascriptcore"
	default:
		return ""
	}
}

func chromium(browser useragent.Browser) bool {
	return expectedEngine(browser) == "v8"
}

func baseLanguage(value string) string {
	first, _, _ := strings.Cut(value, ",")
	first, _, _ = strings.Cut(first, ";")
	base, _, _ := strings.Cut(strings.TrimSpace(first), "-")

	return strings.ToLower(base)
}

func automationFindings(values map[string]any, request Request, agent string) []string {
	codes := []string{}
	navigator := values["navigator"]
	browser := useragent.GetBrowser(agent)
	desktop := useragent.GetDevice(agent) == useragent.DeviceDesktop

	if gpuVendor(values["webgl"]) == "software" {
		codes = append(codes, "software_renderer")
	}

	if navigator != nil && len(list(navigator, "languages")) == 0 {
		codes = append(codes, "missing_languages")
	}

	if navigator != nil && chromium(browser) && desktop && len(list(navigator, "plugins")) == 0 {
		codes = append(codes, "missing_plugins")
	}

	if flavors, ok := values["vendor_flavors"].([]any); ok && chromium(browser) && !slices.Contains(flavors, any("chrome")) {
		codes = append(codes, "missing_chrome_object")
	}

	if request.Trustworthy && !request.Has("sec-fetch-mode") {
		codes = append(codes, "missing_fetch_metadata")
	}

	if !request.Has("accept-language") {
		codes = append(codes, "missing_accept_language")
	}

	if request.TLS != nil && len(request.TLS.JA4) >= 10 && request.TLS.JA4[8:10] == "00" {
		codes = append(codes, "tls_without_alpn")
	}

	return codes
}

func inconsistencyFindings(values map[string]any, request Request, agent string) []string {
	codes := []string{}
	navigator := values["navigator"]
	browser := useragent.GetBrowser(agent)

	scriptAgent := text(navigator, "user_agent")
	if scriptAgent != "" && agent != "" && scriptAgent != agent {
		codes = append(codes, "user_agent_mismatch")
	}

	hintedPlatform := strings.Trim(request.Header("sec-ch-ua-platform"), `"`)
	scriptPlatform := text(values["ua_data"], "platform")
	if hintedPlatform != "" && scriptPlatform != "" && hintedPlatform != scriptPlatform {
		codes = append(codes, "client_hints_mismatch")
	}

	claimed := osFamily(useragent.GetOS(agent))
	platform := osFamily(text(navigator, "platform"))
	compatible := claimed == platform || claimed == "android" && platform == "linux" || claimed == "ios" && platform == "macos"
	if claimed != "" && platform != "" && !compatible {
		codes = append(codes, "platform_mismatch")
	}

	engine := text(values["engine"], "name")
	expected := expectedEngine(browser)
	if engine != "" && engine != "unknown" && expected != "" && engine != expected && claimed != "ios" {
		codes = append(codes, "engine_mismatch")
	}

	renderer := strings.ToLower(text(values["webgl"], "unmasked_renderer"))
	direct3D := strings.Contains(renderer, "direct3d") || strings.Contains(renderer, "d3d1")
	foreignDirect3D := direct3D && claimed != "" && claimed != "windows"
	foreignApple := gpuVendor(values["webgl"]) == "apple" && claimed != "" && claimed != "macos" && claimed != "ios"

	if foreignDirect3D || foreignApple {
		codes = append(codes, "gpu_mismatch")
	}

	languages := list(navigator, "languages")
	header := request.Header("accept-language")
	if len(languages) > 0 && header != "" {
		first, _ := languages[0].(string)
		if baseLanguage(first) != baseLanguage(header) {
			codes = append(codes, "language_mismatch")
		}
	}

	return codes
}
