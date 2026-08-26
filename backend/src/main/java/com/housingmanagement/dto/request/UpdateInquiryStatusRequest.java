package com.housingmanagement.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record UpdateInquiryStatusRequest(

        @NotBlank(message = "status is required")
        @Pattern(regexp = "READ|ARCHIVED", message = "status must be either READ or ARCHIVED")
        String status
) {
}
