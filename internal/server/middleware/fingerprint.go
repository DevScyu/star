package middleware

import (
	"github.com/gofiber/fiber/v3"
	"github.com/tubblelive/star/internal/server/common"
	"github.com/tubblelive/star/internal/server/request"
)

func RequireFingerprint(ctx fiber.Ctx) error {
	star := common.GetState(ctx)

	jwt, err := common.RequestJWT(ctx)
	if err != nil {
		return err
	}

	if jwt.ClientID != star.DefaultApp.Load().ClientID {
		return ctx.Next()
	}

	current := star.Database.GetSessionByFamily(ctx, jwt.SessionID)
	if current == nil || current.UserID != jwt.Subject || !current.Matches(request.GetFingerprint(ctx)) {
		return unauthorized(ctx, "This session was used from a different browser and must be verified again")
	}

	return ctx.Next()
}
