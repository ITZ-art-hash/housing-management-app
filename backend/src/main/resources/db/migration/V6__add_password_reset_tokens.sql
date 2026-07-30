-- =============================================
-- V6: Password reset tokens
-- =============================================

CREATE TABLE password_reset_tokens (
    id              BIGSERIAL           PRIMARY KEY,
    token           VARCHAR(255)        NOT NULL UNIQUE,
    user_id         BIGINT              NOT NULL REFERENCES users(id),
    expiry_date     TIMESTAMP WITH TIME ZONE NOT NULL,
    used            BOOLEAN             NOT NULL DEFAULT FALSE,
    created_by      VARCHAR(255),
    updated_by      VARCHAR(255),
    created_date    TIMESTAMP,
    last_modified_date TIMESTAMP,
    is_deleted      BOOLEAN             NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN             NOT NULL DEFAULT TRUE,
    version         BIGINT
);

CREATE INDEX idx_password_reset_token ON password_reset_tokens(token);
