-- V35: Curated "well-known places" (landmarks, parks, malls, etc.) that properties can be
-- located near. NOTE: `is_active` is intentionally not listed as an own column here — it's
-- already part of the standard BaseEntity audit columns below, so a separate column would
-- duplicate it.
CREATE TABLE well_known_places (
    id                  BIGSERIAL PRIMARY KEY,
    name                VARCHAR(150) NOT NULL,
    description         TEXT,
    latitude            DOUBLE PRECISION,
    longitude           DOUBLE PRECISION,
    city                VARCHAR(100),
    state               VARCHAR(100),
    category            VARCHAR(30) NOT NULL,
    created_by          VARCHAR(255),
    updated_by          VARCHAR(255),
    created_date        TIMESTAMP NOT NULL,
    last_modified_date  TIMESTAMP,
    is_deleted          BOOLEAN NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    version             BIGINT
);

CREATE INDEX idx_well_known_places_name ON well_known_places(name);
CREATE INDEX idx_well_known_places_category ON well_known_places(category);
