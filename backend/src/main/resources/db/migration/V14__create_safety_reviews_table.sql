-- V14: Tenant-submitted safety reviews for properties (1-5 rating + optional comment),
-- feeding into each property's computed security score alongside its safety badges.
CREATE TABLE safety_reviews (
    id                  BIGSERIAL PRIMARY KEY,
    property_id         BIGINT NOT NULL REFERENCES properties(id),
    user_id             BIGINT NOT NULL REFERENCES users(id),
    rating              INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment             VARCHAR(1000),
    created_by          VARCHAR(255),
    updated_by          VARCHAR(255),
    created_date        TIMESTAMP NOT NULL,
    last_modified_date  TIMESTAMP,
    is_deleted          BOOLEAN NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    version             BIGINT,
    CONSTRAINT uq_safety_review_property_user UNIQUE (property_id, user_id)
);

CREATE INDEX idx_safety_reviews_property_id ON safety_reviews(property_id);
