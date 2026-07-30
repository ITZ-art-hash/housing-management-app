package com.housingmanagement.dto.request;

import jakarta.validation.constraints.NotNull;

public record UpdateUserVerificationRequest(

        @NotNull(message = "verified is required")
        Boolean verified
) {
}
