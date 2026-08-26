-- V24: Independent Western/Indian bathroom-type flags for properties, separate from the
-- existing `bathrooms` integer count. A property can have either, both, or (rarely) neither.
ALTER TABLE properties
    ADD COLUMN has_western_bathroom BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN has_indian_bathroom  BOOLEAN NOT NULL DEFAULT FALSE;
