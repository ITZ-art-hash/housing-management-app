package com.housingmanagement.dto.request;

public record InitiateGoLiveRequest(

        // Required only if a payment is actually needed (see PaymentService.requiresPayment) —
        // one of PaymentMethod: UPI, CARD, NETBANKING.
        String paymentMethod
) {
}
