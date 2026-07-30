-- =============================================
-- V2: Houses
-- =============================================

CREATE TABLE houses (
    id              BIGSERIAL       PRIMARY KEY,
    title           VARCHAR(150)    NOT NULL,
    address         VARCHAR(255)    NOT NULL,
    city            VARCHAR(100)    NOT NULL,
    state           VARCHAR(100)    NOT NULL,
    zip_code        VARCHAR(20)     NOT NULL,
    price           NUMERIC(12,2)   NOT NULL,
    bedrooms        INTEGER         NOT NULL,
    bathrooms       INTEGER         NOT NULL,
    area_sqft       INTEGER         NOT NULL,
    status          VARCHAR(20)     NOT NULL,
    description     VARCHAR(2000),
    created_by      VARCHAR(255),
    updated_by      VARCHAR(255),
    created_date    TIMESTAMP,
    last_modified_date TIMESTAMP,
    is_deleted      BOOLEAN         NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    version         BIGINT
);

CREATE INDEX idx_houses_status ON houses(status);
CREATE INDEX idx_houses_city ON houses(city);
