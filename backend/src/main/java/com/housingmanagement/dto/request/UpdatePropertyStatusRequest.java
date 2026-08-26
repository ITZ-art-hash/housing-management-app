package com.housingmanagement.dto.request;

import jakarta.validation.constraints.NotNull;

public record UpdatePropertyStatusRequest(

        @NotNull(message = "active is required")
        Boolean active
) {
}
