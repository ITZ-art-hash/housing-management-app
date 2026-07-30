-- V15: "True cost" breakdown fields on properties, beyond base rent.
-- Nullable/optional (unlike price) so existing listings don't need a backfill;
-- the total-monthly-cost calculation treats a missing value as zero.
ALTER TABLE properties
    ADD COLUMN maintenance_fee      NUMERIC(12, 2),
    ADD COLUMN hoa_fee              NUMERIC(12, 2),
    ADD COLUMN estimated_utilities  NUMERIC(12, 2),
    ADD COLUMN security_deposit     NUMERIC(12, 2);
