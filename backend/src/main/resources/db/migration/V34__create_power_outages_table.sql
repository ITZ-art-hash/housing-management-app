-- V34: Power outage tracking for a property. A renter (property owner) or admin reports an
-- outage as it starts, then resolves it once power is back, which computes the duration.
CREATE TABLE power_outages (
    id                  BIGSERIAL PRIMARY KEY,
    property_id         BIGINT NOT NULL REFERENCES properties(id),
    started_at          TIMESTAMP NOT NULL,
    ended_at            TIMESTAMP,
    duration_minutes    INTEGER,
    reported_by         BIGINT NOT NULL REFERENCES users(id),
    status              VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    power_backup_used   VARCHAR(20),
    notes               TEXT,
    created_by          VARCHAR(255),
    updated_by          VARCHAR(255),
    created_date        TIMESTAMP NOT NULL,
    last_modified_date  TIMESTAMP,
    is_deleted          BOOLEAN NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    version             BIGINT
);

CREATE INDEX idx_power_outages_property_id ON power_outages(property_id);
CREATE INDEX idx_power_outages_property_id_status ON power_outages(property_id, status);
