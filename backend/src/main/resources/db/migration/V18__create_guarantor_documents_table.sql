-- V18: Guarantor document uploads (parent/sponsor letters etc.) attached to a tenant
-- profile, so a tenant without a fixed high income can reassure a private landlord.
-- Files themselves live on Cloudinary; this table just tracks the link + metadata.
CREATE TABLE guarantor_documents (
    id                  BIGSERIAL PRIMARY KEY,
    tenant_profile_id   BIGINT NOT NULL REFERENCES tenant_profiles(id),
    file_name           VARCHAR(255) NOT NULL,
    url                 VARCHAR(500) NOT NULL,
    public_id           VARCHAR(255),
    created_by          VARCHAR(255),
    updated_by          VARCHAR(255),
    created_date        TIMESTAMP NOT NULL,
    last_modified_date  TIMESTAMP,
    is_deleted          BOOLEAN NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    version             BIGINT
);

CREATE INDEX idx_guarantor_documents_tenant_profile_id ON guarantor_documents(tenant_profile_id);
