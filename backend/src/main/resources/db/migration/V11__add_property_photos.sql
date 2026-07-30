-- =============================================
-- V11: Categorized property photos (many per property)
-- =============================================

CREATE TABLE property_photos (
    id BIGSERIAL PRIMARY KEY,
    property_id BIGINT NOT NULL REFERENCES properties(id),
    category VARCHAR(20) NOT NULL,
    custom_label VARCHAR(100),
    url VARCHAR(500) NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_date TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_property_photos_property_id ON property_photos(property_id);

-- Preserve any existing single photo as the first "Property View" photo.
INSERT INTO property_photos (property_id, category, url, sort_order, created_date)
SELECT id, 'PROPERTY_VIEW', image_url, 0, now()
FROM properties
WHERE image_url IS NOT NULL;
