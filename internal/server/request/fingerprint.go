package request

import (
	"net/netip"
	"strings"

	"github.com/gofiber/fiber/v3"
	"github.com/tubblelive/star/internal/fingerprint"
	"github.com/tubblelive/star/internal/server/common"
)

func FingerprintRequest(ctx fiber.Ctx) fingerprint.Request {
	star := common.GetState(ctx)
	details := fingerprint.ConnTLS(ctx.RequestCtx().Conn())
	remote, _ := netip.AddrFromSlice(ctx.RequestCtx().RemoteIP())
	header := star.Config.Proxy.JA4Header
	hostname := ctx.Hostname()
	address, err := netip.ParseAddr(hostname)
	loopback := hostname == "localhost" || strings.HasSuffix(hostname, ".localhost") || err == nil && address.IsLoopback()

	if details == nil && header != "" && star.Config.Proxy.Trusts(remote) {
		details = fingerprint.ProxiedTLS(ctx.Get(header))
	}

	return fingerprint.Request{
		IP:          star.ClientIP(ctx),
		Headers:     fingerprint.ParseHeaders(ctx.Request().Header.RawHeaders()),
		TLS:         details,
		Trustworthy: ctx.Scheme() == "https" || loopback,
	}
}

func GetFingerprint(ctx fiber.Ctx) *fingerprint.Result {
	if cached, ok := ctx.Locals(common.RequestFingerprintKey).(*fingerprint.Result); ok {
		return cached
	}

	star := common.GetState(ctx)
	result, _ := star.Fingerprints.Parse(ctx.Get("x-star-fingerprint"))

	ctx.Locals(common.RequestFingerprintKey, result)
	return result
}
