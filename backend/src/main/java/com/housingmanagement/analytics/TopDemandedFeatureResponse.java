package com.housingmanagement.analytics;

public record TopDemandedFeatureResponse(
        String feature,
        String value,
        long tenantCount
) {
}
