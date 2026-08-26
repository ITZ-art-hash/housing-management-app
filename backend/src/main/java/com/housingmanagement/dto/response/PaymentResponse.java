package com.housingmanagement.dto.response;

import com.housingmanagement.entity.Payment;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Long id,
        Long propertyId,
        BigDecimal amount,
        String paymentType,
        String paymentMethod,
        String paymentStatus,
        String transactionId,
        LocalDateTime createdDate
) {

    public static PaymentResponse from(Payment payment) {
        return new PaymentResponse(
                payment.getId(),
                payment.getProperty().getId(),
                payment.getAmount(),
                payment.getPaymentType().name(),
                payment.getPaymentMethod() == null ? null : payment.getPaymentMethod().name(),
                payment.getPaymentStatus().name(),
                payment.getTransactionId(),
                payment.getCreatedDate());
    }
}
