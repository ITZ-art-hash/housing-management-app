package com.housingmanagement.dto.response;

public record GoLiveResponse(
        Long propertyId,
        boolean requiredPayment,
        PaymentResponse payment,
        boolean propertyNowActive
) {
}
