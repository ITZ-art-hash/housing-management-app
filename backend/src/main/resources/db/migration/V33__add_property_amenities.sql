-- V33: Property amenities — ~50 additional fields across 8 categories (building, community &
-- location, utilities, ATM & banking, outdoor & recreation, transportation, safety, pets), plus
-- separate corner/visitor/security parking-detail flags.
--
-- NOTE: `has_cctv`, `has_intercom` and `furnished_status` already exist on `properties` from
-- earlier migrations (V3/V29) and are intentionally NOT re-added here — reuse the existing columns.

ALTER TABLE properties
    -- Building
    ADD COLUMN has_gym               BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_elevator          BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN number_of_floors      INTEGER,
    ADD COLUMN has_play_area         BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_parking           BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_car_parking       BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN parking_type          VARCHAR(30),
    ADD COLUMN has_security          BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_power_backup      BOOLEAN         NOT NULL DEFAULT FALSE,

    -- Community & Location
    ADD COLUMN nearest_park_distance     VARCHAR(50),
    ADD COLUMN nearest_park_name         VARCHAR(100),
    ADD COLUMN has_community_court       BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN distance_to_railway       VARCHAR(50),
    ADD COLUMN distance_to_bus_stop      VARCHAR(50),
    ADD COLUMN distance_to_airport       VARCHAR(50),
    ADD COLUMN near_well_known_place     BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN well_known_place_name     VARCHAR(100),
    ADD COLUMN well_known_place_distance VARCHAR(50),

    -- Utilities
    ADD COLUMN has_water_supply      BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_electricity       BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_ups               BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_inverter          BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_gas_connection    BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_internet          BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN internet_provider     VARCHAR(100),
    ADD COLUMN has_ac                BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_heater            BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_geyser            BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_washing_machine   BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_refrigerator      BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_microwave         BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_ro                BOOLEAN         NOT NULL DEFAULT FALSE,

    -- ATM & Banking
    ADD COLUMN has_atm_nearby        BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN atm_distance          VARCHAR(50),
    ADD COLUMN atm_type              VARCHAR(20),
    ADD COLUMN nearest_bank_name     VARCHAR(100),
    ADD COLUMN bank_distance         VARCHAR(50),
    ADD COLUMN has_upi_availability  BOOLEAN         NOT NULL DEFAULT FALSE,

    -- Outdoor & Recreation
    ADD COLUMN has_garden              BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_balcony             BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_terrace             BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_swimming_pool       BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_clubhouse           BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_community_hall      BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_children_play_area  BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_jogging_track       BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_yoga_deck           BOOLEAN       NOT NULL DEFAULT FALSE,

    -- Transportation
    ADD COLUMN distance_to_metro       VARCHAR(50),
    ADD COLUMN distance_to_highway     VARCHAR(50),
    ADD COLUMN nearest_highway_name    VARCHAR(100),
    ADD COLUMN has_bus_service         BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_auto_stand          BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_cab_service         BOOLEAN       NOT NULL DEFAULT FALSE,

    -- Safety
    ADD COLUMN has_fire_safety         BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_earthquake_safety   BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_emergency_exit      BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_first_aid           BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN has_doctor_nearby       BOOLEAN       NOT NULL DEFAULT FALSE,
    ADD COLUMN hospital_distance       VARCHAR(50),
    ADD COLUMN police_station_distance VARCHAR(50),

    -- Pets
    ADD COLUMN allows_pets           BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN pet_friendly_park     BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN pet_care_service      BOOLEAN         NOT NULL DEFAULT FALSE,

    -- Parking detail
    ADD COLUMN has_corner_parking    BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN has_visitor_parking   BOOLEAN         NOT NULL DEFAULT FALSE,
    ADD COLUMN parking_security      BOOLEAN         NOT NULL DEFAULT FALSE;

-- Multi-select enum collections, matching the existing property_room_types pattern.
CREATE TABLE property_court_types (
    property_id BIGINT NOT NULL REFERENCES properties(id),
    court_type  VARCHAR(20) NOT NULL
);

CREATE INDEX idx_property_court_types_property_id ON property_court_types(property_id);

CREATE TABLE property_bus_routes (
    property_id BIGINT NOT NULL REFERENCES properties(id),
    bus_route   VARCHAR(100) NOT NULL
);

CREATE INDEX idx_property_bus_routes_property_id ON property_bus_routes(property_id);

CREATE INDEX idx_properties_furnished_status      ON properties(furnished_status);
CREATE INDEX idx_properties_has_gym               ON properties(has_gym);
CREATE INDEX idx_properties_has_elevator          ON properties(has_elevator);
CREATE INDEX idx_properties_has_parking           ON properties(has_parking);
CREATE INDEX idx_properties_near_well_known_place ON properties(near_well_known_place);
