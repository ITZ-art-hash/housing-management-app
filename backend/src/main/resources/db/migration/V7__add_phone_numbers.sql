-- =============================================
-- V7: Add phone numbers to users, properties, and tenant profiles
-- =============================================

ALTER TABLE users ADD COLUMN phone VARCHAR(10);
ALTER TABLE properties ADD COLUMN phone VARCHAR(10);
ALTER TABLE tenant_profiles ADD COLUMN phone VARCHAR(10);
