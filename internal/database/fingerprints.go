package database

import "github.com/tubblelive/star/internal/fingerprint"

type Fingerprint struct {
	FingerprintStable       *string `json:"fingerprint_stable" db:"fingerprint_stable"`
	FingerprintCrossBrowser *string `json:"fingerprint_cross_browser" db:"fingerprint_cross_browser"`
	FingerprintFull         *string `json:"fingerprint_full" db:"fingerprint_full"`
}

func FingerprintOf(result *fingerprint.Result) Fingerprint {
	if result == nil {
		return Fingerprint{}
	}

	fingerprint := Fingerprint{
		FingerprintCrossBrowser: &result.IDs.CrossBrowser,
		FingerprintFull:         &result.IDs.Full,
	}

	if result.IDs.Stable != "" {
		fingerprint.FingerprintStable = &result.IDs.Stable
	}

	return fingerprint
}

func (f Fingerprint) Matches(result *fingerprint.Result) bool {
	return f.FingerprintStable != nil && result != nil && *f.FingerprintStable == result.IDs.Stable
}
