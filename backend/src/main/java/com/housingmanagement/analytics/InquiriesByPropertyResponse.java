package com.housingmanagement.analytics;

public record InquiriesByPropertyResponse(
        Long propertyId,
        String propertyTitle,
        long inquiryCount
) {
}
