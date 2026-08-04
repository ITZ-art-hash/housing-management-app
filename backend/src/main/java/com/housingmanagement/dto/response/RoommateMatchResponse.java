package com.housingmanagement.dto.response;

import com.housingmanagement.entity.TenantProfile;

import java.math.BigDecimal;
import java.util.Map;

public record RoommateMatchResponse(
        Long tenantProfileId,
        Long userId,
        String firstName,
        String lastName,
        BigDecimal budget,
        String cleanlinessLevel,
        String sleepSchedule,
        String smokingPreference,
        String petsPreference,
        Integer matchScore,
        Map<String, Integer> scoreBreakdown,
        boolean recommended
) {

    public static RoommateMatchResponse of(TenantProfile candidate, int matchScore, Map<String, Integer> breakdown, boolean recommended) {
        return new RoommateMatchResponse(
                candidate.getId(),
                candidate.getUser().getId(),
                candidate.getUser().getFirstName(),
                candidate.getUser().getLastName(),
                candidate.getBudget(),
                candidate.getCleanlinessLevel() == null ? null : candidate.getCleanlinessLevel().name(),
                candidate.getSleepSchedule() == null ? null : candidate.getSleepSchedule().name(),
                candidate.getSmokingPreference() == null ? null : candidate.getSmokingPreference().name(),
                candidate.getPetsPreference() == null ? null : candidate.getPetsPreference().name(),
                matchScore,
                breakdown,
                recommended);
    }
}
