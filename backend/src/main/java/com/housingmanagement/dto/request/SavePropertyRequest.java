package com.housingmanagement.dto.request;

import jakarta.validation.constraints.NotNull;

public record SavePropertyRequest(

        @NotNull(message = "Property id is required")
        Long propertyId
) {
}
