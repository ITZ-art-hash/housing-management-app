-- V26: Big-Five-style personality trait scores (0-100), computed by the frontend quiz and
-- stored here for use in roommate compatibility scoring. All nullable — null means the tenant
-- hasn't taken the quiz yet.
ALTER TABLE tenant_profiles
    ADD COLUMN personality_openness          INTEGER,
    ADD COLUMN personality_conscientiousness INTEGER,
    ADD COLUMN personality_extraversion      INTEGER,
    ADD COLUMN personality_agreeableness     INTEGER,
    ADD COLUMN personality_neuroticism       INTEGER;
