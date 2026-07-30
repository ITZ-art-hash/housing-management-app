package com.housingmanagement.dto.response;

import com.housingmanagement.entity.Property;

import java.util.List;
import java.util.Map;

public record MatchResultResponse(
        Long propertyId,
        Integer matchScore,
        Map<String, Integer> scoreBreakdown,
        PropertyResponse property
) {

    public static MatchResultResponse of(Property property, int matchScore, Map<String, Integer> breakdown) {
        return of(property, matchScore, breakdown, null, 0L);
    }

    public static MatchResultResponse of(
            Property property, int matchScore, Map<String, Integer> breakdown,
            Double averageSafetyRating, long safetyReviewCount) {
        return new MatchResultResponse(property.getId(), matchScore, breakdown,
                PropertyResponse.from(property, List.of(), averageSafetyRating, safetyReviewCount));
    }
}
