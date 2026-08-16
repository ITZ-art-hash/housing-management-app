package com.housingmanagement.entity;

import com.housingmanagement.enums.AtmType;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.CourtType;
import com.housingmanagement.enums.FurnishedStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.ParkingType;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.RenovationStage;
import com.housingmanagement.enums.RoomType;
import com.housingmanagement.enums.SocialEnvironment;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.Set;

@Entity
@Table(name = "properties")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Property extends BaseEntity {

    @Column(name = "title", nullable = false, length = 150)
    private String title;

    @Column(name = "address", nullable = false, length = 255)
    private String address;

    @Column(name = "city", nullable = false, length = 100)
    private String city;

    @Column(name = "state", nullable = false, length = 100)
    private String state;

    @Column(name = "zip_code", nullable = false, length = 20)
    private String zipCode;

    @Column(name = "phone", length = 10)
    private String phone;

    @Column(name = "price", nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(name = "bedrooms", nullable = false)
    private Integer bedrooms;

    @Column(name = "bathrooms", nullable = false)
    private Integer bathrooms;

    @Column(name = "area_sqft", nullable = false)
    private Integer areaSqft;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private PropertyStatus status;

    @Column(name = "description", length = 2000)
    private String description;

    @Column(name = "floors", nullable = false)
    private Integer floors;

    @Column(name = "has_pool", nullable = false)
    private boolean hasPool;

    @Column(name = "has_western_bathroom", nullable = false)
    private boolean hasWesternBathroom;

    @Column(name = "has_indian_bathroom", nullable = false)
    private boolean hasIndianBathroom;

    @Column(name = "year_built")
    private Integer yearBuilt;

    @Enumerated(EnumType.STRING)
    @Column(name = "condition_status", nullable = false, length = 20)
    private ConditionStatus conditionStatus;

    @Column(name = "integrity_score", nullable = false)
    private Integer integrityScore;

    @Column(name = "under_renovation", nullable = false)
    private boolean underRenovation;

    @Enumerated(EnumType.STRING)
    @Column(name = "renovation_stage", length = 20)
    private RenovationStage renovationStage;

    @Enumerated(EnumType.STRING)
    @Column(name = "location_rating", nullable = false, length = 20)
    private LocationRating locationRating;

    @Column(name = "distance_to_healthcare")
    private Double distanceToHealthcare;

    @Column(name = "distance_to_education")
    private Double distanceToEducation;

    @Column(name = "distance_to_major_roads")
    private Double distanceToMajorRoads;

    @Column(name = "fire_department_response_time")
    private Double fireDepartmentResponseTime;

    @Enumerated(EnumType.STRING)
    @Column(name = "community_environment", nullable = false, length = 20)
    private CommunityEnvironment communityEnvironment;

    @Enumerated(EnumType.STRING)
    @Column(name = "social_environment", nullable = false, length = 20)
    private SocialEnvironment socialEnvironment;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "has_security_guard", nullable = false)
    private boolean hasSecurityGuard;

    @Column(name = "has_gated_entry", nullable = false)
    private boolean hasGatedEntry;

    @Column(name = "has_cctv", nullable = false)
    private boolean hasCctv;

    @Column(name = "has_biometric_access", nullable = false)
    private boolean hasBiometricAccess;

    @Column(name = "has_intercom", nullable = false)
    private boolean hasIntercom;

    @Column(name = "female_only_floors", nullable = false)
    private boolean femaleOnlyFloors;

    @Column(name = "visitor_logging_policy", nullable = false)
    private boolean visitorLoggingPolicy;

    @Column(name = "maintenance_fee", precision = 12, scale = 2)
    private BigDecimal maintenanceFee;

    @Column(name = "hoa_fee", precision = 12, scale = 2)
    private BigDecimal hoaFee;

    @Column(name = "estimated_utilities", precision = 12, scale = 2)
    private BigDecimal estimatedUtilities;

    @Column(name = "security_deposit", precision = 12, scale = 2)
    private BigDecimal securityDeposit;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private User owner;

    @Column(name = "max_roommates")
    private Integer maxRoommates;

    @Column(name = "is_shared_property", nullable = false)
    private boolean sharedProperty;

    @Column(name = "rent_per_room", precision = 12, scale = 2)
    private BigDecimal rentPerRoom;

    @Column(name = "available_rooms")
    private Integer availableRooms;

    @Enumerated(EnumType.STRING)
    @Column(name = "furnished_status", length = 20)
    private FurnishedStatus furnishedStatus;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "property_room_types", joinColumns = @JoinColumn(name = "property_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "room_type", length = 20)
    @Builder.Default
    private Set<RoomType> roomTypes = new java.util.HashSet<>();

    @Column(name = "view_count", nullable = false)
    @Builder.Default
    private Integer viewCount = 0;

    // ===================== Amenities: Building =====================

    @Column(name = "has_gym", nullable = false)
    private boolean hasGym;

    @Column(name = "has_elevator", nullable = false)
    private boolean hasElevator;

    @Column(name = "number_of_floors")
    private Integer numberOfFloors;

    @Column(name = "has_play_area", nullable = false)
    private boolean hasPlayArea;

    @Column(name = "has_parking", nullable = false)
    private boolean hasParking;

    @Column(name = "has_car_parking", nullable = false)
    private boolean hasCarParking;

    @Enumerated(EnumType.STRING)
    @Column(name = "parking_type", length = 30)
    private ParkingType parkingType;

    @Column(name = "has_security", nullable = false)
    private boolean hasSecurity;

    @Column(name = "has_power_backup", nullable = false)
    private boolean hasPowerBackup;

    // ===================== Amenities: Community & Location =====================

    @Column(name = "nearest_park_distance", length = 50)
    private String nearestParkDistance;

    @Column(name = "nearest_park_name", length = 100)
    private String nearestParkName;

    @Column(name = "has_community_court", nullable = false)
    private boolean hasCommunityCourt;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "property_court_types", joinColumns = @JoinColumn(name = "property_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "court_type", length = 20)
    @Builder.Default
    private Set<CourtType> courtTypes = new java.util.HashSet<>();

    @Column(name = "distance_to_railway", length = 50)
    private String distanceToRailway;

    @Column(name = "distance_to_bus_stop", length = 50)
    private String distanceToBusStop;

    @Column(name = "distance_to_airport", length = 50)
    private String distanceToAirport;

    @Column(name = "near_well_known_place", nullable = false)
    private boolean nearWellKnownPlace;

    @Column(name = "well_known_place_name", length = 100)
    private String wellKnownPlaceName;

    @Column(name = "well_known_place_distance", length = 50)
    private String wellKnownPlaceDistance;

    // ===================== Amenities: Utilities =====================

    @Column(name = "has_water_supply", nullable = false)
    private boolean hasWaterSupply;

    @Column(name = "has_electricity", nullable = false)
    private boolean hasElectricity;

    @Column(name = "has_ups", nullable = false)
    private boolean hasUps;

    @Column(name = "has_inverter", nullable = false)
    private boolean hasInverter;

    @Column(name = "has_gas_connection", nullable = false)
    private boolean hasGasConnection;

    @Column(name = "has_internet", nullable = false)
    private boolean hasInternet;

    @Column(name = "internet_provider", length = 100)
    private String internetProvider;

    @Column(name = "has_ac", nullable = false)
    private boolean hasAc;

    @Column(name = "has_heater", nullable = false)
    private boolean hasHeater;

    @Column(name = "has_geyser", nullable = false)
    private boolean hasGeyser;

    @Column(name = "has_washing_machine", nullable = false)
    private boolean hasWashingMachine;

    @Column(name = "has_refrigerator", nullable = false)
    private boolean hasRefrigerator;

    @Column(name = "has_microwave", nullable = false)
    private boolean hasMicrowave;

    @Column(name = "has_ro", nullable = false)
    private boolean hasRo;

    // ===================== Amenities: ATM & Banking =====================

    @Column(name = "has_atm_nearby", nullable = false)
    private boolean hasAtmNearby;

    @Column(name = "atm_distance", length = 50)
    private String atmDistance;

    @Enumerated(EnumType.STRING)
    @Column(name = "atm_type", length = 20)
    private AtmType atmType;

    @Column(name = "nearest_bank_name", length = 100)
    private String nearestBankName;

    @Column(name = "bank_distance", length = 50)
    private String bankDistance;

    @Column(name = "has_upi_availability", nullable = false)
    private boolean hasUpiAvailability;

    // ===================== Amenities: Outdoor & Recreation =====================

    @Column(name = "has_garden", nullable = false)
    private boolean hasGarden;

    @Column(name = "has_balcony", nullable = false)
    private boolean hasBalcony;

    @Column(name = "has_terrace", nullable = false)
    private boolean hasTerrace;

    @Column(name = "has_swimming_pool", nullable = false)
    private boolean hasSwimmingPool;

    @Column(name = "has_clubhouse", nullable = false)
    private boolean hasClubhouse;

    @Column(name = "has_community_hall", nullable = false)
    private boolean hasCommunityHall;

    @Column(name = "has_children_play_area", nullable = false)
    private boolean hasChildrenPlayArea;

    @Column(name = "has_jogging_track", nullable = false)
    private boolean hasJoggingTrack;

    @Column(name = "has_yoga_deck", nullable = false)
    private boolean hasYogaDeck;

    // ===================== Amenities: Transportation =====================

    @Column(name = "distance_to_metro", length = 50)
    private String distanceToMetro;

    @Column(name = "distance_to_highway", length = 50)
    private String distanceToHighway;

    @Column(name = "nearest_highway_name", length = 100)
    private String nearestHighwayName;

    @Column(name = "has_bus_service", nullable = false)
    private boolean hasBusService;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "property_bus_routes", joinColumns = @JoinColumn(name = "property_id"))
    @Column(name = "bus_route", length = 100)
    @Builder.Default
    private Set<String> busRouteNumbers = new java.util.HashSet<>();

    @Column(name = "has_auto_stand", nullable = false)
    private boolean hasAutoStand;

    @Column(name = "has_cab_service", nullable = false)
    private boolean hasCabService;

    // ===================== Amenities: Safety =====================

    @Column(name = "has_fire_safety", nullable = false)
    private boolean hasFireSafety;

    @Column(name = "has_earthquake_safety", nullable = false)
    private boolean hasEarthquakeSafety;

    @Column(name = "has_emergency_exit", nullable = false)
    private boolean hasEmergencyExit;

    @Column(name = "has_first_aid", nullable = false)
    private boolean hasFirstAid;

    @Column(name = "has_doctor_nearby", nullable = false)
    private boolean hasDoctorNearby;

    @Column(name = "hospital_distance", length = 50)
    private String hospitalDistance;

    @Column(name = "police_station_distance", length = 50)
    private String policeStationDistance;

    // ===================== Amenities: Pets =====================

    @Column(name = "allows_pets", nullable = false)
    private boolean allowsPets;

    @Column(name = "pet_friendly_park", nullable = false)
    private boolean petFriendlyPark;

    @Column(name = "pet_care_service", nullable = false)
    private boolean petCareService;

    // ===================== Amenities: Parking detail =====================

    @Column(name = "has_corner_parking", nullable = false)
    private boolean hasCornerParking;

    @Column(name = "has_visitor_parking", nullable = false)
    private boolean hasVisitorParking;

    @Column(name = "parking_security", nullable = false)
    private boolean parkingSecurity;
}
