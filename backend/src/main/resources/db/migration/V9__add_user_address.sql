-- =============================================
-- V9: Add address to users
-- =============================================

ALTER TABLE users ADD COLUMN address VARCHAR(500);
