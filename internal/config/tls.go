package config

type TLSConfig struct {
	CertFile string `env:"TLS_CERT_FILE,"`
	KeyFile  string `env:"TLS_KEY_FILE,"`
}

func (c *TLSConfig) Enabled() bool {
	return c.CertFile != "" && c.KeyFile != ""
}
