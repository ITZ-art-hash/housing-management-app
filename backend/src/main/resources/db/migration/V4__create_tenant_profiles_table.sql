-- =============================================
-- V4: Tenant profiles (1:1 with users)
-- =============================================

CREATE TABLE tenant_profiles (
    id                                  BIGSERIAL       PRIMARY KEY,
    user_id                             BIGINT          NOT NULL REFERENCES users(id),
    budget                              NUMERIC(12,2)   NOT NULL,
    preferred_bedrooms_min              INTEGER         NOT NULL,
    preferred_bedrooms_max              INTEGER         NOT NULL,
    prefers_pool                        BOOLEAN         NOT NULL DEFAULT FALSE,
    preferred_location_rating           VARCHAR(20),
    preferred_community_environment     VARCHAR(20),
    preferred_social_environment        VARCHAR(20),
    max_distance_healthcare             DOUBLE PRECISION,
    max_distance_education              DOUBLE PRECISION,
    max_distance_roads                  DOUBLE PRECISION,
    created_by      VARCHAR(255),
    updated_by      VARCHAR(255),
    created_date    TIMESTAMP,
    last_modified_date TIMESTAMP,
    is_deleted      BOOLEAN         NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    version         BIGINT
);

CREATE UNIQUE INDEX uk_tenant_profiles_user_id ON tenant_profiles(user_id);
