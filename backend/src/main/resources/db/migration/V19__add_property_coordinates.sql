-- V19: Optional lat/lng coordinates on properties, enabling straight-line-distance
-- based "commute to a landmark" search filtering (see PropertySpecifications.withinCommuteDistance).
-- Nullable: a property without coordinates set simply can't be matched by this filter.
ALTER TABLE properties
    ADD COLUMN latitude   DOUBLE PRECISION,
    ADD COLUMN longitude  DOUBLE PRECISION;
