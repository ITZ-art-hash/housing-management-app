package com.housingmanagement.enums;

import java.math.BigDecimal;

public enum PriceRange {
    RANGE_0_50K(BigDecimal.ZERO, new BigDecimal("50000")),
    RANGE_50_100K(new BigDecimal("50000"), new BigDecimal("100000")),
    RANGE_100_200K(new BigDecimal("100000"), new BigDecimal("200000")),
    RANGE_200_500K(new BigDecimal("200000"), new BigDecimal("500000")),
    RANGE_500K_PLUS(new BigDecimal("500000"), null);

    private final BigDecimal min;
    private final BigDecimal max;

    PriceRange(BigDecimal min, BigDecimal max) {
        this.min = min;
        this.max = max;
    }

    public BigDecimal getMin() {
        return min;
    }

    public BigDecimal getMax() {
        return max;
    }

    public static PriceRange fromPrice(BigDecimal price) {
        for (PriceRange range : values()) {
            if (price.compareTo(range.min) >= 0 && (range.max == null || price.compareTo(range.max) < 0)) {
                return range;
            }
        }
        return RANGE_500K_PLUS;
    }
}
