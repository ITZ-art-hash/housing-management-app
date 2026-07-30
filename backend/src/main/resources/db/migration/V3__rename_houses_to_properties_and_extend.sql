-- =============================================
-- V3: Rename houses -> properties, extend with matching/analytics attributes
-- =============================================

ALTER TABLE houses RENAME TO properties;
ALTER INDEX idx_houses_status RENAME TO idx_properties_status;
ALTER INDEX idx_houses_city RENAME TO idx_properties_city;

ALTER TABLE properties
    ADD COLUMN floors                          INTEGER         NOT NULL DEFAULT 1,
    ADD COLUMN has_pool                        BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN year_built                      INTEGER,
    ADD COLUMN condition_status                VARCHAR(20)     NOT NULL DEFAULT 'GOOD',
    ADD COLUMN integrity_score                 INTEGER         NOT NULL DEFAULT 50,
    ADD COLUMN under_renovation                BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN renovation_stage                VARCHAR(20),
    ADD COLUMN location_rating                 VARCHAR(20)     NOT NULL DEFAULT 'GOOD',
    ADD COLUMN distance_to_healthcare          DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN distance_to_education           DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN distance_to_major_roads         DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN fire_department_response_time   DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN community_environment           VARCHAR(20)     NOT NULL DEFAULT 'SILENT',
    ADD COLUMN social_environment              VARCHAR(20)     NOT NULL DEFAULT 'NEUTRAL';

ALTER TABLE properties ADD CONSTRAINT chk_properties_integrity_score
    CHECK (integrity_score BETWEEN 0 AND 100);

CREATE INDEX idx_properties_location_rating ON properties(location_rating);
CREATE INDEX idx_properties_condition_status ON properties(condition_status);
CREATE INDEX idx_properties_community_environment ON properties(community_environment);
