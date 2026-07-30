-- =============================================
-- V12: Cloudinary migration — property photos now store a Cloudinary public_id
-- =============================================

ALTER TABLE property_photos ADD COLUMN public_id VARCHAR(255);

-- Any pre-Cloudinary rows point at local disk files that are no longer served
-- once the local /uploads static handler is removed — nothing usable to migrate.
DELETE FROM property_photos WHERE public_id IS NULL;
