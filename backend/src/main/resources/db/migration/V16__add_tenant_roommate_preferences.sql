-- V16: Roommate/co-living matching opt-in and lifestyle preferences on tenant profiles.
-- Lifestyle columns are nullable (optional, unlike the opt-in flag) so an existing
-- tenant profile isn't forced to answer them before it can be saved again.
ALTER TABLE tenant_profiles
    ADD COLUMN seeking_roommate    BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN cleanliness_level   VARCHAR(20),
    ADD COLUMN sleep_schedule      VARCHAR(20),
    ADD COLUMN smoking_preference  VARCHAR(20),
    ADD COLUMN pets_preference     VARCHAR(20);
