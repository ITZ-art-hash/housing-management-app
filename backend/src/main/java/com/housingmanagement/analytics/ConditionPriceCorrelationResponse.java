package com.housingmanagement.analytics;

import java.math.BigDecimal;

public record ConditionPriceCorrelationResponse(
        String conditionStatus,
        BigDecimal avgPrice,
        long propertyCount
) {
}
