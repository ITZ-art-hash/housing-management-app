-- V31: Tenant "favorites" list — a simple bookmark of a property, idempotent per tenant/property pair.
CREATE TABLE saved_properties (
    id           BIGSERIAL PRIMARY KEY,
    tenant_id    BIGINT NOT NULL REFERENCES users(id),
    property_id  BIGINT NOT NULL REFERENCES properties(id),
    created_date TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT uq_saved_properties_tenant_property UNIQUE (tenant_id, property_id)
);

CREATE INDEX idx_saved_properties_tenant_id ON saved_properties(tenant_id);
