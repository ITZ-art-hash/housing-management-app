package com.housingmanagement.dto.request;

import jakarta.validation.constraints.NotNull;

public record UpdateTenantVerificationRequest(

        @NotNull(message = "identityVerified is required")
        Boolean identityVerified,

        @NotNull(message = "incomeVerified is required")
        Boolean incomeVerified,

        @NotNull(message = "pastLandlordReferenceVerified is required")
        Boolean pastLandlordReferenceVerified
) {
}
