-- V23: Multi-roommate matching support — how many roommates the tenant is looking for,
-- whether the same preferences apply to every open spot, and room arrangement preference.
-- All nullable, same reasoning as V16/V21/V22 (optional preferences).
ALTER TABLE tenant_profiles
    ADD COLUMN roommates_needed               INTEGER,
    ADD COLUMN apply_preferences_to_all_spots BOOLEAN DEFAULT TRUE,
    ADD COLUMN room_arrangement               VARCHAR(30);
