package com.housingmanagement.dto.response;

import com.housingmanagement.entity.Property;
import com.housingmanagement.enums.PriceRange;
import com.housingmanagement.enums.RoomType;
import com.housingmanagement.service.SecurityScoreCalculator;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

public record PropertyResponse(
        Long id,
        String title,
        String address,
        String city,
        String state,
        String zipCode,
        String phone,
        BigDecimal price,
        String priceRange,
        Integer bedrooms,
        Integer bathrooms,
        Integer areaSqft,
        String status,
        String description,
        Integer floors,
        boolean hasPool,
        boolean hasWesternBathroom,
        boolean hasIndianBathroom,
        Integer yearBuilt,
        String conditionStatus,
        Integer integrityScore,
        boolean underRenovation,
        String renovationStage,
        String locationRating,
        Double distanceToHealthcare,
        Double distanceToEducation,
        Double distanceToMajorRoads,
        Double fireDepartmentResponseTime,
        String communityEnvironment,
        String socialEnvironment,
        String imageUrl,
        boolean hasSecurityGuard,
        boolean hasGatedEntry,
        boolean hasCctv,
        boolean hasBiometricAccess,
        boolean hasIntercom,
        boolean femaleOnlyFloors,
        boolean visitorLoggingPolicy,
        int securityScore,
        Double averageSafetyRating,
        Long safetyReviewCount,
        BigDecimal maintenanceFee,
        BigDecimal hoaFee,
        BigDecimal estimatedUtilities,
        BigDecimal securityDeposit,
        BigDecimal totalMonthlyCost,
        Double latitude,
        Double longitude,
        List<PropertyPhotoResponse> photos,
        LocalDateTime createdDate,
        LocalDateTime lastModifiedDate,
        Integer maxRoommates,
        boolean isSharedProperty,
        BigDecimal rentPerRoom,
        Integer availableRooms,
        String furnishedStatus,
        List<String> roomTypes,
        Long ownerId,
        String ownerName,
        int viewCount,

        // ===================== Amenities: Building =====================

        boolean hasGym,
        boolean hasElevator,
        Integer numberOfFloors,
        boolean hasPlayArea,
        boolean hasParking,
        boolean hasCarParking,
        String parkingType,
        boolean hasSecurity,
        boolean hasPowerBackup,

        // ===================== Amenities: Community & Location =====================

        String nearestParkDistance,
        String nearestParkName,
        boolean hasCommunityCourt,
        List<String> courtTypes,
        String distanceToRailway,
        String distanceToBusStop,
        String distanceToAirport,
        boolean nearWellKnownPlace,
        String wellKnownPlaceName,
        String wellKnownPlaceDistance,

        // ===================== Amenities: Utilities =====================

        boolean hasWaterSupply,
        boolean hasElectricity,
        boolean hasUps,
        boolean hasInverter,
        boolean hasGasConnection,
        boolean hasInternet,
        String internetProvider,
        boolean hasAc,
        boolean hasHeater,
        boolean hasGeyser,
        boolean hasWashingMachine,
        boolean hasRefrigerator,
        boolean hasMicrowave,
        boolean hasRo,

        // ===================== Amenities: ATM & Banking =====================

        boolean hasAtmNearby,
        String atmDistance,
        String atmType,
        String nearestBankName,
        String bankDistance,
        boolean hasUpiAvailability,

        // ===================== Amenities: Outdoor & Recreation =====================

        boolean hasGarden,
        boolean hasBalcony,
        boolean hasTerrace,
        boolean hasSwimmingPool,
        boolean hasClubhouse,
        boolean hasCommunityHall,
        boolean hasChildrenPlayArea,
        boolean hasJoggingTrack,
        boolean hasYogaDeck,

        // ===================== Amenities: Transportation =====================

        String distanceToMetro,
        String distanceToHighway,
        String nearestHighwayName,
        boolean hasBusService,
        List<String> busRouteNumbers,
        boolean hasAutoStand,
        boolean hasCabService,

        // ===================== Amenities: Safety =====================

        boolean hasFireSafety,
        boolean hasEarthquakeSafety,
        boolean hasEmergencyExit,
        boolean hasFirstAid,
        boolean hasDoctorNearby,
        String hospitalDistance,
        String policeStationDistance,

        // ===================== Amenities: Pets =====================

        boolean allowsPets,
        boolean petFriendlyPark,
        boolean petCareService,

        // ===================== Amenities: Parking detail =====================

        boolean hasCornerParking,
        boolean hasVisitorParking,
        boolean parkingSecurity,

        // ===================== Favorites (Phase 2) =====================

        long favoriteCount
) {

    public static PropertyResponse from(Property property) {
        return from(property, List.of(), null, 0L, 0L);
    }

    public static PropertyResponse from(Property property, List<PropertyPhotoResponse> photos) {
        return from(property, photos, null, 0L, 0L);
    }

    public static PropertyResponse from(
            Property property, List<PropertyPhotoResponse> photos, Double averageSafetyRating, long safetyReviewCount) {
        return from(property, photos, averageSafetyRating, safetyReviewCount, 0L);
    }

    public static PropertyResponse from(
            Property property, List<PropertyPhotoResponse> photos, Double averageSafetyRating,
            long safetyReviewCount, long favoriteCount) {
        BigDecimal totalMonthlyCost = property.getPrice()
                .add(nullToZero(property.getMaintenanceFee()))
                .add(nullToZero(property.getHoaFee()))
                .add(nullToZero(property.getEstimatedUtilities()));
        return new PropertyResponse(
                property.getId(),
                property.getTitle(),
                property.getAddress(),
                property.getCity(),
                property.getState(),
                property.getZipCode(),
                property.getPhone(),
                property.getPrice(),
                PriceRange.fromPrice(property.getPrice()).name(),
                property.getBedrooms(),
                property.getBathrooms(),
                property.getAreaSqft(),
                property.getStatus().name(),
                property.getDescription(),
                property.getFloors(),
                property.isHasPool(),
                property.isHasWesternBathroom(),
                property.isHasIndianBathroom(),
                property.getYearBuilt(),
                property.getConditionStatus().name(),
                property.getIntegrityScore(),
                property.isUnderRenovation(),
                property.getRenovationStage() == null ? null : property.getRenovationStage().name(),
                property.getLocationRating().name(),
                property.getDistanceToHealthcare(),
                property.getDistanceToEducation(),
                property.getDistanceToMajorRoads(),
                property.getFireDepartmentResponseTime(),
                property.getCommunityEnvironment().name(),
                property.getSocialEnvironment().name(),
                property.getImageUrl(),
                property.isHasSecurityGuard(),
                property.isHasGatedEntry(),
                property.isHasCctv(),
                property.isHasBiometricAccess(),
                property.isHasIntercom(),
                property.isFemaleOnlyFloors(),
                property.isVisitorLoggingPolicy(),
                SecurityScoreCalculator.score(property, averageSafetyRating),
                averageSafetyRating,
                safetyReviewCount,
                property.getMaintenanceFee(),
                property.getHoaFee(),
                property.getEstimatedUtilities(),
                property.getSecurityDeposit(),
                totalMonthlyCost,
                property.getLatitude(),
                property.getLongitude(),
                photos,
                property.getCreatedDate(),
                property.getLastModifiedDate(),
                property.getMaxRoommates(),
                property.isSharedProperty(),
                property.getRentPerRoom(),
                property.getAvailableRooms(),
                property.getFurnishedStatus() == null ? null : property.getFurnishedStatus().name(),
                toRoomTypeNames(property.getRoomTypes()),
                property.getOwner() == null ? null : property.getOwner().getId(),
                property.getOwner() == null ? null : (property.getOwner().getFirstName() + " " + property.getOwner().getLastName()),
                property.getViewCount() == null ? 0 : property.getViewCount(),
                property.isHasGym(),
                property.isHasElevator(),
                property.getNumberOfFloors(),
                property.isHasPlayArea(),
                property.isHasParking(),
                property.isHasCarParking(),
                property.getParkingType() == null ? null : property.getParkingType().name(),
                property.isHasSecurity(),
                property.isHasPowerBackup(),
                property.getNearestParkDistance(),
                property.getNearestParkName(),
                property.isHasCommunityCourt(),
                toStringNames(property.getCourtTypes()),
                property.getDistanceToRailway(),
                property.getDistanceToBusStop(),
                property.getDistanceToAirport(),
                property.isNearWellKnownPlace(),
                property.getWellKnownPlaceName(),
                property.getWellKnownPlaceDistance(),
                property.isHasWaterSupply(),
                property.isHasElectricity(),
                property.isHasUps(),
                property.isHasInverter(),
                property.isHasGasConnection(),
                property.isHasInternet(),
                property.getInternetProvider(),
                property.isHasAc(),
                property.isHasHeater(),
                property.isHasGeyser(),
                property.isHasWashingMachine(),
                property.isHasRefrigerator(),
                property.isHasMicrowave(),
                property.isHasRo(),
                property.isHasAtmNearby(),
                property.getAtmDistance(),
                property.getAtmType() == null ? null : property.getAtmType().name(),
                property.getNearestBankName(),
                property.getBankDistance(),
                property.isHasUpiAvailability(),
                property.isHasGarden(),
                property.isHasBalcony(),
                property.isHasTerrace(),
                property.isHasSwimmingPool(),
                property.isHasClubhouse(),
                property.isHasCommunityHall(),
                property.isHasChildrenPlayArea(),
                property.isHasJoggingTrack(),
                property.isHasYogaDeck(),
                property.getDistanceToMetro(),
                property.getDistanceToHighway(),
                property.getNearestHighwayName(),
                property.isHasBusService(),
                property.getBusRouteNumbers() == null ? List.of() : List.copyOf(property.getBusRouteNumbers()),
                property.isHasAutoStand(),
                property.isHasCabService(),
                property.isHasFireSafety(),
                property.isHasEarthquakeSafety(),
                property.isHasEmergencyExit(),
                property.isHasFirstAid(),
                property.isHasDoctorNearby(),
                property.getHospitalDistance(),
                property.getPoliceStationDistance(),
                property.isAllowsPets(),
                property.isPetFriendlyPark(),
                property.isPetCareService(),
                property.isHasCornerParking(),
                property.isHasVisitorParking(),
                property.isParkingSecurity(),
                favoriteCount);
    }

    private static List<String> toRoomTypeNames(Set<RoomType> roomTypes) {
        return roomTypes == null ? List.of() : roomTypes.stream().map(RoomType::name).toList();
    }

    private static <E extends Enum<E>> List<String> toStringNames(Set<E> values) {
        return values == null ? List.of() : values.stream().map(Enum::name).toList();
    }

    private static BigDecimal nullToZero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
