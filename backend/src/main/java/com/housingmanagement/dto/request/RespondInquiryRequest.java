package com.housingmanagement.dto.request;

import jakarta.validation.constraints.NotBlank;

public record RespondInquiryRequest(

        @NotBlank(message = "Response message is required")
        String responseMessage
) {
}
