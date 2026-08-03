-- V22: Expands roommate matching (started in V16, extended in V21) with age range,
-- drinking habits, work/study schedule, guest policy, and house social vibe.
-- All nullable, same reasoning as V16/V21 — optional preferences, no forced backfill.
ALTER TABLE tenant_profiles
    ADD COLUMN preferred_roommate_age_min INTEGER,
    ADD COLUMN preferred_roommate_age_max INTEGER,
    ADD COLUMN drinking_preference        VARCHAR(20),
    ADD COLUMN work_schedule              VARCHAR(20),
    ADD COLUMN guest_policy               VARCHAR(30),
    ADD COLUMN house_social_vibe          VARCHAR(30);
