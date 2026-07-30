package com.housingmanagement.dto.response;

import com.housingmanagement.entity.SafetyReview;

import java.time.LocalDateTime;

public record SafetyReviewResponse(
        Long id,
        Long propertyId,
        Long userId,
        String reviewerFirstName,
        String reviewerLastName,
        Integer rating,
        String comment,
        LocalDateTime createdDate
) {

    public static SafetyReviewResponse from(SafetyReview review) {
        return new SafetyReviewResponse(
                review.getId(),
                review.getProperty().getId(),
                review.getUser().getId(),
                review.getUser().getFirstName(),
                review.getUser().getLastName(),
                review.getRating(),
                review.getComment(),
                review.getCreatedDate());
    }
}
