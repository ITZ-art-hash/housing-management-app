-- V30: Tenant-to-renter inquiries about a property. A tenant sends a message; the property's
-- owner (renter) reads it, optionally responds, or archives it.
CREATE TABLE inquiries (
    id                  BIGSERIAL PRIMARY KEY,
    property_id         BIGINT NOT NULL REFERENCES properties(id),
    tenant_id           BIGINT NOT NULL REFERENCES users(id),
    message             TEXT NOT NULL,
    status              VARCHAR(20) NOT NULL DEFAULT 'NEW',
    response_message    TEXT,
    responded_at        TIMESTAMP,
    created_by          VARCHAR(255),
    updated_by          VARCHAR(255),
    created_date        TIMESTAMP NOT NULL,
    last_modified_date  TIMESTAMP,
    is_deleted          BOOLEAN NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    version             BIGINT
);

CREATE INDEX idx_inquiries_property_id ON inquiries(property_id);
CREATE INDEX idx_inquiries_tenant_id ON inquiries(tenant_id);
