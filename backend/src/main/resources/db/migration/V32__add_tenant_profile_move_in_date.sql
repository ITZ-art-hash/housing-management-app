-- V32: Optional target move-in date, set by the tenant on their profile.
ALTER TABLE tenant_profiles
    ADD COLUMN move_in_date DATE;
