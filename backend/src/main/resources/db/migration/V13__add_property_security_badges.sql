-- V13: Security & safety badges on properties (hardware/services + policy filters)
ALTER TABLE properties
    ADD COLUMN has_security_guard      BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN has_gated_entry         BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN has_cctv                BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN has_biometric_access    BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN has_intercom            BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN female_only_floors      BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN visitor_logging_policy  BOOLEAN NOT NULL DEFAULT FALSE;
