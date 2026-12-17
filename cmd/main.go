package main

import (
	"crypto/tls"
	"fmt"
	"log/slog"
	"net"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/tubblelive/star/cmd/initializer"
	"github.com/tubblelive/star/internal/config"
	"github.com/tubblelive/star/internal/fingerprint"
	"github.com/tubblelive/star/internal/server"
)

func listen(app *fiber.App, settings *config.Config) error {
	address := fmt.Sprintf("[::]:%d", settings.Port)
	if !settings.TLS.Enabled() {
		return app.Listen(address)
	}

	certificate, err := tls.LoadX509KeyPair(settings.TLS.CertFile, settings.TLS.KeyFile)
	if err != nil {
		return fmt.Errorf("failed to load tls certificate: %w", err)
	}

	inner, err := net.Listen("tcp", address)
	if err != nil {
		return err
	}

	return app.Listener(fingerprint.Listen(inner, &tls.Config{
		Certificates: []tls.Certificate{certificate},
		MinVersion:   tls.VersionTLS12,
	}))
}

func main() {
	started := time.Now()
	star := initializer.PrepareServer()

	if star == nil {
		os.Exit(1)
	}

	app, err := server.CreateServer(star)
	if err != nil {
		slog.Error("failed to create server", "err", err)
		os.Exit(1)
	}

	shutdown := make(chan os.Signal, 1)
	signal.Notify(shutdown, os.Interrupt, syscall.SIGTERM)

	app.Hooks().OnListen(func(data fiber.ListenData) error {
		elapsed := time.Since(started)
		slog.Info("star authorization server started", "startup", elapsed, "port", data.Port)
		return nil
	})

	go func() {
		if err := listen(app, star.Config); err != nil {
			slog.Error("failed to start server", "err", err)
			os.Exit(1)
		}
	}()

	<-shutdown
	slog.Info("shutting down star authorization server")

	if err := app.ShutdownWithTimeout(time.Second * 15); err != nil {
		slog.Error("failed to gracefully shutdown server", "err", err)
	}

	star.Database.Close()
}
