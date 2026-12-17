package fingerprint

import "encoding/json"

type Status string

const (
	StatusOK          Status = "ok"
	StatusNoised      Status = "noised"
	StatusSpoofed     Status = "spoofed"
	StatusUnsupported Status = "unsupported"
	StatusError       Status = "error"
	StatusTimeout     Status = "timeout"
)

type Signal struct {
	Value  json.RawMessage `json:"value"`
	Status Status          `json:"status"`
}

type Payload struct {
	Signals  map[string]Signal `json:"signals"`
	Findings Findings          `json:"findings"`
}

type Findings struct {
	Automation      []string `json:"automation"`
	Tampering       []string `json:"tampering"`
	Inconsistencies []string `json:"inconsistencies"`
	Protections     []string `json:"protections"`
}

var clientSignals = []string{
	"canvas",
	"webgl",
	"webgl_render",
	"webgpu",
	"audio",
	"fonts",
	"glyphs",
	"font_metrics",
	"system",
	"dom_rect",
	"math",
	"engine",
	"architecture",
	"screen",
	"navigator",
	"ua_data",
	"timezone",
	"intl",
	"media",
	"css",
	"speech",
	"codecs",
	"storage",
	"keyboard",
	"authenticator",
	"vendor_flavors",
}
