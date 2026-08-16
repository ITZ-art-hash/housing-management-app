package com.housingmanagement.dto.request;

import com.housingmanagement.enums.AtmType;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.FurnishedStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.ParkingType;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.RenovationStage;
import com.housingmanagement.enums.SocialEnvironment;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record PropertyRequest(

        @NotBlank(message = "Title is required")
        @Size(max = 150, message = "Title must be at most 150 characters")
        String title,

        @NotBlank(message = "Address is required")
        @Size(max = 255, message = "Address must be at most 255 characters")
        String address,

        @NotBlank(message = "City is required")
        @Size(max = 100, message = "City must be at most 100 characters")
        String city,

        @NotBlank(message = "State is required")
        @Size(max = 100, message = "State must be at most 100 characters")
        String state,

        @NotBlank(message = "Zip code is required")
        @Size(max = 20, message = "Zip code must be at most 20 characters")
        String zipCode,

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "\\d{10}", message = "Phone number must be exactly 10 digits")
        String phone,

        @NotNull(message = "Price is required")
        @DecimalMin(value = "0.0", inclusive = true, message = "Price must be zero or greater")
        BigDecimal price,

        @NotNull(message = "Bedrooms is required")
        @Min(value = 0, message = "Bedrooms must be zero or greater")
        Integer bedrooms,

        @NotNull(message = "Bathrooms is required")
        @Min(value = 0, message = "Bathrooms must be zero or greater")
        Integer bathrooms,

        @NotNull(message = "Area is required")
        @Min(value = 1, message = "Area must be greater than zero")
        Integer areaSqft,

        @NotNull(message = "Status is required")
        PropertyStatus status,

        @Size(max = 2000, message = "Description must be at most 2000 characters")
        String description,

        @NotNull(message = "Floors is required")
        @Min(value = 1, message = "Floors must be at least 1")
        Integer floors,

        @NotNull(message = "Has pool is required")
        Boolean hasPool,

        @NotNull(message = "Has western bathroom is required")
        Boolean hasWesternBathroom,

        @NotNull(message = "Has indian bathroom is required")
        Boolean hasIndianBathroom,

        Integer yearBuilt,

        @NotNull(message = "Condition status is required")
        ConditionStatus conditionStatus,

        @NotNull(message = "Integrity score is required")
        @Min(value = 0, message = "Integrity score must be at least 0")
        @Max(value = 100, message = "Integrity score must be at most 100")
        Integer integrityScore,

        @NotNull(message = "Under renovation is required")
        Boolean underRenovation,

        RenovationStage renovationStage,

        @NotNull(message = "Location rating is required")
        LocationRating locationRating,

        @DecimalMin(value = "0.0", message = "Distance to healthcare must be zero or greater")
        Double distanceToHealthcare,

        @DecimalMin(value = "0.0", message = "Distance to education must be zero or greater")
        Double distanceToEducation,

        @DecimalMin(value = "0.0", message = "Distance to major roads must be zero or greater")
        Double distanceToMajorRoads,

        @DecimalMin(value = "0.0", message = "Fire department response time must be zero or greater")
        Double fireDepartmentResponseTime,

        @NotNull(message = "Community environment is required")
        CommunityEnvironment communityEnvironment,

        @NotNull(message = "Social environment is required")
        SocialEnvironment socialEnvironment,

        @NotNull(message = "Has security guard is required")
        Boolean hasSecurityGuard,

        @NotNull(message = "Has gated entry is required")
        Boolean hasGatedEntry,

        @NotNull(message = "Has CCTV is required")
        Boolean hasCctv,

        @NotNull(message = "Has biometric access is required")
        Boolean hasBiometricAccess,

        @NotNull(message = "Has intercom is required")
        Boolean hasIntercom,

        @NotNull(message = "Female-only floors is required")
        Boolean femaleOnlyFloors,

        @NotNull(message = "Visitor logging policy is required")
        Boolean visitorLoggingPolicy,

        @DecimalMin(value = "0.0", message = "Maintenance fee must be zero or greater")
        BigDecimal maintenanceFee,

        @DecimalMin(value = "0.0", message = "HOA fee must be zero or greater")
        BigDecimal hoaFee,

        @DecimalMin(value = "0.0", message = "Estimated utilities must be zero or greater")
        BigDecimal estimatedUtilities,

        @DecimalMin(value = "0.0", message = "Security deposit must be zero or greater")
        BigDecimal securityDeposit,

        @DecimalMin(value = "-90.0", message = "Latitude must be between -90 and 90")
        @DecimalMax(value = "90.0", message = "Latitude must be between -90 and 90")
        Double latitude,

        @DecimalMin(value = "-180.0", message = "Longitude must be between -180 and 180")
        @DecimalMax(value = "180.0", message = "Longitude must be between -180 and 180")
        Double longitude,

        @Min(value = 1, message = "Max roommates must be at least 1")
        Integer maxRoommates,

        Boolean isSharedProperty,

        @DecimalMin(value = "0.0", message = "Rent per room must be zero or greater")
        BigDecimal rentPerRoom,

        @Min(value = 0, message = "Available rooms must be zero or greater")
        Integer availableRooms,

        FurnishedStatus furnishedStatus,

        List<String> roomTypes,

        Long ownerId,

        // ===================== Amenities: Building =====================

        Boolean hasGym,
        Boolean hasElevator,
        @Min(value = 1, message = "Number of floors must be at least 1")
        Integer numberOfFloors,
        Boolean hasPlayArea,
        Boolean hasParking,
        Boolean hasCarParking,
        ParkingType parkingType,
        Boolean hasSecurity,
        Boolean hasPowerBackup,

        // ===================== Amenities: Community & Location =====================

        @Size(max = 50, message = "Nearest park distance must be at most 50 characters")
        String nearestParkDistance,
        @Size(max = 100, message = "Nearest park name must be at most 100 characters")
        String nearestParkName,
        Boolean hasCommunityCourt,
        List<String> courtTypes,
        @Size(max = 50, message = "Distance to railway must be at most 50 characters")
        String distanceToRailway,
        @Size(max = 50, message = "Distance to bus stop must be at most 50 characters")
        String distanceToBusStop,
        @Size(max = 50, message = "Distance to airport must be at most 50 characters")
        String distanceToAirport,
        Boolean nearWellKnownPlace,
        @Size(max = 100, message = "Well-known place name must be at most 100 characters")
        String wellKnownPlaceName,
        @Size(max = 50, message = "Well-known place distance must be at most 50 characters")
        String wellKnownPlaceDistance,

        // ===================== Amenities: Utilities =====================

        Boolean hasWaterSupply,
        Boolean hasElectricity,
        Boolean hasUps,
        Boolean hasInverter,
        Boolean hasGasConnection,
        Boolean hasInternet,
        @Size(max = 100, message = "Internet provider must be at most 100 characters")
        String internetProvider,
        Boolean hasAc,
        Boolean hasHeater,
        Boolean hasGeyser,
        Boolean hasWashingMachine,
        Boolean hasRefrigerator,
        Boolean hasMicrowave,
        Boolean hasRo,

        // ===================== Amenities: ATM & Banking =====================

        Boolean hasAtmNearby,
        @Size(max = 50, message = "ATM distance must be at most 50 characters")
        String atmDistance,
        AtmType atmType,
        @Size(max = 100, message = "Nearest bank name must be at most 100 characters")
        String nearestBankName,
        @Size(max = 50, message = "Bank distance must be at most 50 characters")
        String bankDistance,
        Boolean hasUpiAvailability,

        // ===================== Amenities: Outdoor & Recreation =====================

        Boolean hasGarden,
        Boolean hasBalcony,
        Boolean hasTerrace,
        Boolean hasSwimmingPool,
        Boolean hasClubhouse,
        Boolean hasCommunityHall,
        Boolean hasChildrenPlayArea,
        Boolean hasJoggingTrack,
        Boolean hasYogaDeck,

        // ===================== Amenities: Transportation =====================

        @Size(max = 50, message = "Distance to metro must be at most 50 characters")
        String distanceToMetro,
        @Size(max = 50, message = "Distance to highway must be at most 50 characters")
        String distanceToHighway,
        @Size(max = 100, message = "Nearest highway name must be at most 100 characters")
        String nearestHighwayName,
        Boolean hasBusService,
        List<String> busRouteNumbers,
        Boolean hasAutoStand,
        Boolean hasCabService,

        // ===================== Amenities: Safety =====================

        Boolean hasFireSafety,
        Boolean hasEarthquakeSafety,
        Boolean hasEmergencyExit,
        Boolean hasFirstAid,
        Boolean hasDoctorNearby,
        @Size(max = 50, message = "Hospital distance must be at most 50 characters")
        String hospitalDistance,
        @Size(max = 50, message = "Police station distance must be at most 50 characters")
        String policeStationDistance,

        // ===================== Amenities: Pets =====================

        Boolean allowsPets,
        Boolean petFriendlyPark,
        Boolean petCareService,

        // ===================== Amenities: Parking detail =====================

        Boolean hasCornerParking,
        Boolean hasVisitorParking,
        Boolean parkingSecurity
) {
}
