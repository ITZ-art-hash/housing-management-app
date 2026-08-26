-- V36: Simulated payments for the property "Go Live" flow (see PaymentService for details —
-- there is no real payment gateway integration in this project; this models the data/state a
-- real integration would later plug into).
CREATE TABLE payments (
    id                  BIGSERIAL PRIMARY KEY,
    renter_id           BIGINT NOT NULL REFERENCES users(id),
    property_id         BIGINT NOT NULL REFERENCES properties(id),
    amount              NUMERIC(10,2) NOT NULL,
    payment_type        VARCHAR(20) NOT NULL,
    payment_method      VARCHAR(20),
    payment_status      VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    transaction_id      VARCHAR(100),
    created_by          VARCHAR(255),
    updated_by          VARCHAR(255),
    created_date        TIMESTAMP NOT NULL,
    last_modified_date  TIMESTAMP,
    is_deleted          BOOLEAN NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    version             BIGINT
);

CREATE INDEX idx_payments_renter_id ON payments(renter_id);
CREATE INDEX idx_payments_property_id ON payments(property_id);
