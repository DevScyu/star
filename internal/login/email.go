package login

import (
	"github.com/gofiber/fiber/v3"
	"github.com/tubblelive/star/internal/database"
	"github.com/tubblelive/star/internal/state"
)

type RequireEmailStage struct {
	Next  string  `json:"next"`
	Flow  string  `json:"flow"`
	Email *string `json:"email"`
}

func CreateRequireEmailStage(
	ctx fiber.Ctx,
	star *state.StarServer,
	user *database.User,
	account *database.Account,
) (*RequireEmailStage, error) {
	token, err := createFlow(ctx, star, user, account, database.StageEmailRequired)
	if err != nil {
		return nil, err
	}

	var suggested *string
	if account != nil {
		suggested = account.Email
	}

	return &RequireEmailStage{
		Next:  string(database.StageEmailRequired),
		Flow:  token,
		Email: suggested,
	}, nil
}

type RequireEmailVerificationStage struct {
	Next  string `json:"next"`
	Flow  string `json:"flow"`
	Email string `json:"email"`
}

func CreateRequireEmailVerificationStage(
	ctx fiber.Ctx,
	star *state.StarServer,
	user *database.User,
	account *database.Account,
	email string,
) (*RequireEmailVerificationStage, error) {
	token, err := createFlow(ctx, star, user, account, database.StageEmailUnverified)
	if err != nil {
		return nil, err
	}

	return &RequireEmailVerificationStage{
		Next:  string(database.StageEmailUnverified),
		Flow:  token,
		Email: email,
	}, nil
}
