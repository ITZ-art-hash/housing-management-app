package com.housingmanagement.analytics;

import java.math.BigDecimal;

public record AvgPriceByRangeResponse(
        String priceRange,
        BigDecimal avgPrice,
        long propertyCount
) {
}
