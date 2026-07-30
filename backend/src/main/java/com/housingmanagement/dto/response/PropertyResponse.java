package com.housingmanagement.dto.response;

import com.housingmanagement.entity.Property;
import com.housingmanagement.enums.PriceRange;
import com.housingmanagement.service.SecurityScoreCalculator;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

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
        LocalDateTime lastModifiedDate
) {

    public static PropertyResponse from(Property property) {
        return from(property, List.of(), null, 0L);
    }

    public static PropertyResponse from(Property property, List<PropertyPhotoResponse> photos) {
        return from(property, photos, null, 0L);
    }

    public static PropertyResponse from(
            Property property, List<PropertyPhotoResponse> photos, Double averageSafetyRating, long safetyReviewCount) {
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
                property.getLastModifiedDate());
    }

    private static BigDecimal nullToZero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
