package types

type FingerprintResponse struct {
	Token     string `json:"token"`
	ExpiresIn int64  `json:"expires_in"`
}
