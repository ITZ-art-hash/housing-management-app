package com.housingmanagement.dto.response;

import com.housingmanagement.entity.SavedProperty;

import java.math.BigDecimal;
import java.time.Instant;

public record SavedPropertyResponse(
        Long id,
        Long propertyId,
        String propertyTitle,
        BigDecimal propertyPrice,
        Instant savedAt
) {

    public static SavedPropertyResponse from(SavedProperty savedProperty) {
        return new SavedPropertyResponse(
                savedProperty.getId(),
                savedProperty.getProperty().getId(),
                savedProperty.getProperty().getTitle(),
                savedProperty.getProperty().getPrice(),
                savedProperty.getCreatedDate());
    }
}
