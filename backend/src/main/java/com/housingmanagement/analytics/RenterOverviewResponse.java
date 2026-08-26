package com.housingmanagement.analytics;

public record RenterOverviewResponse(
        long totalViews,
        long totalInquiries,
        double responseRatePercent,
        double conversionRatePercent
) {
}
