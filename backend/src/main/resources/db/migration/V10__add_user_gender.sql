-- =============================================
-- V10: Add gender to users
-- =============================================

ALTER TABLE users ADD COLUMN gender VARCHAR(20) NOT NULL DEFAULT 'NOT_SPECIFIED';
