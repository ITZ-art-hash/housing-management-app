package com.housingmanagement.dto.response;

import com.housingmanagement.entity.Inquiry;

import java.time.Instant;
import java.time.LocalDateTime;

public record InquiryResponse(
        Long id,
        Long propertyId,
        String propertyTitle,
        Long tenantId,
        String tenantName,
        String message,
        String status,
        String responseMessage,
        Instant respondedAt,
        LocalDateTime createdDate
) {

    public static InquiryResponse from(Inquiry inquiry) {
        return new InquiryResponse(
                inquiry.getId(),
                inquiry.getProperty().getId(),
                inquiry.getProperty().getTitle(),
                inquiry.getTenant().getId(),
                inquiry.getTenant().getFirstName() + " " + inquiry.getTenant().getLastName(),
                inquiry.getMessage(),
                inquiry.getStatus().name(),
                inquiry.getResponseMessage(),
                inquiry.getRespondedAt(),
                inquiry.getCreatedDate());
    }
}
