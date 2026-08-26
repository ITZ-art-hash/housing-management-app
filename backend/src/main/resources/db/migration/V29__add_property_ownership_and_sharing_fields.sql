-- V29: Renter-owned listings and roommate/sharing details. owner_id is nullable — null means a
-- legacy/admin-managed listing not owned by any renter. Deliberately no total_rent column: the
-- existing price field already represents the whole-property rent.
ALTER TABLE properties
    ADD COLUMN owner_id           BIGINT REFERENCES users(id),
    ADD COLUMN max_roommates      INTEGER,
    ADD COLUMN is_shared_property BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN rent_per_room      NUMERIC(12,2),
    ADD COLUMN available_rooms    INTEGER,
    ADD COLUMN furnished_status   VARCHAR(20),
    ADD COLUMN view_count         INTEGER NOT NULL DEFAULT 0;

CREATE INDEX idx_properties_owner_id ON properties(owner_id);

CREATE TABLE property_room_types (
    property_id BIGINT NOT NULL REFERENCES properties(id),
    room_type   VARCHAR(20) NOT NULL
);

CREATE INDEX idx_property_room_types_property_id ON property_room_types(property_id);

CREATE TABLE property_view_events (
    id           BIGSERIAL PRIMARY KEY,
    property_id  BIGINT NOT NULL REFERENCES properties(id),
    viewed_at    TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_property_view_events_property_id ON property_view_events(property_id);
