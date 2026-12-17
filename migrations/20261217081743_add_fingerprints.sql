-- +goose Up
ALTER TABLE sessions
    ADD COLUMN fingerprint_stable VARCHAR(64),
    ADD COLUMN fingerprint_cross_browser VARCHAR(64),
    ADD COLUMN fingerprint_full VARCHAR(64);

ALTER TABLE authorization_codes
    ADD COLUMN fingerprint_stable VARCHAR(64),
    ADD COLUMN fingerprint_cross_browser VARCHAR(64),
    ADD COLUMN fingerprint_full VARCHAR(64);

ALTER TABLE device_authorizations
    ADD COLUMN fingerprint_stable VARCHAR(64),
    ADD COLUMN fingerprint_cross_browser VARCHAR(64),
    ADD COLUMN fingerprint_full VARCHAR(64);

ALTER TABLE audit_logs
    ADD COLUMN fingerprint_stable VARCHAR(64),
    ADD COLUMN fingerprint_cross_browser VARCHAR(64),
    ADD COLUMN fingerprint_full VARCHAR(64);

CREATE INDEX sessions_fingerprint_stable_lookup ON sessions (fingerprint_stable) WHERE fingerprint_stable IS NOT NULL;
CREATE INDEX sessions_fingerprint_cross_browser_lookup ON sessions (fingerprint_cross_browser) WHERE fingerprint_cross_browser IS NOT NULL;
CREATE INDEX sessions_fingerprint_full_lookup ON sessions (fingerprint_full) WHERE fingerprint_full IS NOT NULL;

CREATE INDEX audit_logs_fingerprint_stable_lookup ON audit_logs (fingerprint_stable, created_at DESC, id DESC) WHERE fingerprint_stable IS NOT NULL;
CREATE INDEX audit_logs_fingerprint_cross_browser_lookup ON audit_logs (fingerprint_cross_browser, created_at DESC, id DESC) WHERE fingerprint_cross_browser IS NOT NULL;
CREATE INDEX audit_logs_fingerprint_full_lookup ON audit_logs (fingerprint_full, created_at DESC, id DESC) WHERE fingerprint_full IS NOT NULL;

-- +goose Down
DROP INDEX audit_logs_fingerprint_full_lookup;
DROP INDEX audit_logs_fingerprint_cross_browser_lookup;
DROP INDEX audit_logs_fingerprint_stable_lookup;
DROP INDEX sessions_fingerprint_full_lookup;
DROP INDEX sessions_fingerprint_cross_browser_lookup;
DROP INDEX sessions_fingerprint_stable_lookup;

ALTER TABLE audit_logs
    DROP COLUMN fingerprint_full,
    DROP COLUMN fingerprint_cross_browser,
    DROP COLUMN fingerprint_stable;

ALTER TABLE device_authorizations
    DROP COLUMN fingerprint_full,
    DROP COLUMN fingerprint_cross_browser,
    DROP COLUMN fingerprint_stable;

ALTER TABLE authorization_codes
    DROP COLUMN fingerprint_full,
    DROP COLUMN fingerprint_cross_browser,
    DROP COLUMN fingerprint_stable;

ALTER TABLE sessions
    DROP COLUMN fingerprint_full,
    DROP COLUMN fingerprint_cross_browser,
    DROP COLUMN fingerprint_stable;
