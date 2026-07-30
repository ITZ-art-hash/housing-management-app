package com.housingmanagement.dashboard;

public record AccessibilityByPriceRangeResponse(
        String priceRange,
        double avgDistanceToHealthcare,
        double avgDistanceToEducation,
        double avgDistanceToMajorRoads,
        long propertyCount
) {
}
