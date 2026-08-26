package com.housingmanagement.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record UpdateRenterVerificationRequest(

        @NotBlank(message = "status is required")
        @Pattern(regexp = "VERIFIED|REJECTED", message = "status must be either VERIFIED or REJECTED")
        String status
) {
}
