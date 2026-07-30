package com.housingmanagement.dashboard;

import java.math.BigDecimal;

public record DashboardKpisResponse(
        long totalProperties,
        long totalTenants,
        BigDecimal averageRent,
        double occupancyRatePercent,
        long propertiesAvailableNow,
        long highDemandProperties,
        double averageMatchScore
) {
}
