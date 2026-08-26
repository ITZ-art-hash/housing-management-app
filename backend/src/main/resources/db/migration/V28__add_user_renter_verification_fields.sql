-- V28: Renter-side identity verification. A renter registers with an ID proof, which starts
-- PENDING until an admin verifies it; tenants leave these columns null.
ALTER TABLE users
    ADD COLUMN id_proof_type             VARCHAR(30),
    ADD COLUMN id_proof_url              VARCHAR(500),
    ADD COLUMN renter_verification_status VARCHAR(20),
    ADD COLUMN agreed_to_terms_at        TIMESTAMP;
