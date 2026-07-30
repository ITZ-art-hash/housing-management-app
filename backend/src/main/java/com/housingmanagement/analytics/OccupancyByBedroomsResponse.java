package com.housingmanagement.analytics;

public record OccupancyByBedroomsResponse(
        Integer bedrooms,
        String status,
        long propertyCount
) {
}
