-- V21: Two more optional roommate-matching preferences on tenant profiles, alongside the
-- lifestyle columns added in V16 — nullable for the same reason (existing profiles shouldn't
-- be forced to answer them before being saved again).
ALTER TABLE tenant_profiles
    ADD COLUMN preferred_roommate_gender VARCHAR(20),
    ADD COLUMN dietary_preference        VARCHAR(20);
