-- =============================================
-- V8: Add contact email to tenant profiles
-- =============================================

ALTER TABLE tenant_profiles ADD COLUMN email VARCHAR(255);
