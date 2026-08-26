package com.housingmanagement.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateInquiryRequest(

        @NotNull(message = "Property id is required")
        Long propertyId,

        @NotBlank(message = "Message is required")
        String message
) {
}
