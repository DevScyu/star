package fingerprint

import (
	"crypto/sha256"
	"crypto/tls"
	"encoding/hex"
	"fmt"
	"net"
	"slices"
	"strings"
)

type TLS struct {
	JA4    string `json:"ja4"`
	Source string `json:"source"`
}

type Conn struct {
	net.Conn
	TLS *TLS
}

type listener struct {
	net.Listener
}

func (l listener) Accept() (net.Conn, error) {
	conn, err := l.Listener.Accept()
	if err != nil {
		return nil, err
	}

	return &Conn{Conn: conn}, nil
}

func Listen(inner net.Listener, config *tls.Config) net.Listener {
	captured := config.Clone()
	next := config.GetConfigForClient

	captured.GetConfigForClient = func(hello *tls.ClientHelloInfo) (*tls.Config, error) {
		if conn, ok := hello.Conn.(*Conn); ok {
			conn.TLS = &TLS{JA4: JA4(hello), Source: "native"}
		}

		if next != nil {
			return next(hello)
		}

		return nil, nil
	}

	return tls.NewListener(listener{inner}, captured)
}

func ConnTLS(conn net.Conn) *TLS {
	secure, ok := conn.(*tls.Conn)
	if !ok {
		return nil
	}

	wrapped, ok := secure.NetConn().(*Conn)
	if !ok {
		return nil
	}

	return wrapped.TLS
}

func ProxiedTLS(ja4 string) *TLS {
	value := strings.TrimSpace(ja4)
	parts := strings.Split(value, "_")

	if len(parts) != 3 || len(parts[0]) != 10 || len(parts[1]) != 12 || len(parts[2]) != 12 {
		return nil
	}

	return &TLS{JA4: value, Source: "proxy"}
}

func grease(value uint16) bool {
	return value&0x0f0f == 0x0a0a && value>>8 == value&0xff
}

func hexList(values []uint16) []string {
	encoded := make([]string, 0, len(values))
	for _, value := range values {
		encoded = append(encoded, fmt.Sprintf("%04x", value))
	}

	return encoded
}

func truncatedSHA256(values []string) string {
	if len(values) == 0 {
		return "000000000000"
	}

	sum := sha256.Sum256([]byte(strings.Join(values, ",")))
	return hex.EncodeToString(sum[:])[:12]
}

func alpnCode(protocols []string) string {
	if len(protocols) == 0 || protocols[0] == "" {
		return "00"
	}

	protocol := protocols[0]
	first := protocol[0]
	last := protocol[len(protocol)-1]

	alphanumeric := func(char byte) bool {
		return char >= '0' && char <= '9' || char >= 'a' && char <= 'z' || char >= 'A' && char <= 'Z'
	}

	if alphanumeric(first) && alphanumeric(last) {
		return string([]byte{first, last})
	}

	encoded := hex.EncodeToString([]byte(protocol))
	return encoded[:1] + encoded[len(encoded)-1:]
}

func versionCode(versions []uint16) string {
	names := map[uint16]string{
		tls.VersionTLS13: "13",
		tls.VersionTLS12: "12",
		tls.VersionTLS11: "11",
		tls.VersionTLS10: "10",
		0x0300:           "s3",
	}

	highest := uint16(0)
	for _, version := range versions {
		if !grease(version) && names[version] != "" && version > highest {
			highest = version
		}
	}

	if highest == 0 {
		return "00"
	}

	return names[highest]
}

func JA4(hello *tls.ClientHelloInfo) string {
	ciphers := slices.DeleteFunc(slices.Clone(hello.CipherSuites), grease)
	extensions := slices.DeleteFunc(slices.Clone(hello.Extensions), grease)

	sni := "i"
	if hello.ServerName != "" {
		sni = "d"
	}

	prefix := fmt.Sprintf(
		"t%s%s%02d%02d%s",
		versionCode(hello.SupportedVersions),
		sni,
		min(len(ciphers), 99),
		min(len(extensions), 99),
		alpnCode(hello.SupportedProtos),
	)

	sortedCiphers := hexList(ciphers)
	slices.Sort(sortedCiphers)

	hashedExtensions := hexList(slices.DeleteFunc(extensions, func(extension uint16) bool {
		return extension == 0x0000 || extension == 0x0010
	}))
	slices.Sort(hashedExtensions)

	algorithms := make([]uint16, 0, len(hello.SignatureSchemes))
	for _, scheme := range hello.SignatureSchemes {
		algorithms = append(algorithms, uint16(scheme))
	}

	extensionsHash := truncatedSHA256(hashedExtensions)
	if len(hashedExtensions) > 0 && len(algorithms) > 0 {
		extensionsHash = truncatedSHA256([]string{strings.Join(hashedExtensions, ",") + "_" + strings.Join(hexList(algorithms), ",")})
	}

	return prefix + "_" + truncatedSHA256(sortedCiphers) + "_" + extensionsHash
}
