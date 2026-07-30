-- V17: Admin-verified trust badges on tenant profiles. Identity/income/landlord-reference
-- are toggled by an admin (mirrors users.email_verified); "guarantor attached" is NOT
-- stored here — it's computed from whether a guarantor_documents row exists (see V18).
ALTER TABLE tenant_profiles
    ADD COLUMN identity_verified                 BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN income_verified                    BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN past_landlord_reference_verified   BOOLEAN NOT NULL DEFAULT FALSE;
