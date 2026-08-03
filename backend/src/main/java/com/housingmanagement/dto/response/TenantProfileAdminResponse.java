package com.housingmanagement.dto.response;

import com.housingmanagement.entity.TenantProfile;

import java.math.BigDecimal;

public record TenantProfileAdminResponse(
        Long id,
        Long userId,
        String firstName,
        String lastName,
        String userEmail,
        String phone,
        String email,
        BigDecimal budget,
        Integer preferredBedroomsMin,
        Integer preferredBedroomsMax,
        boolean prefersPool,
        String preferredLocationRating,
        String preferredCommunityEnvironment,
        String preferredSocialEnvironment,
        Double maxDistanceHealthcare,
        Double maxDistanceEducation,
        Double maxDistanceRoads,
        boolean seekingRoommate,
        String cleanlinessLevel,
        String sleepSchedule,
        String smokingPreference,
        String petsPreference,
        String preferredRoommateGender,
        String dietaryPreference,
        boolean identityVerified,
        boolean incomeVerified,
        boolean pastLandlordReferenceVerified,
        boolean guarantorAttached
) {

    public static TenantProfileAdminResponse from(TenantProfile profile, boolean guarantorAttached) {
        return new TenantProfileAdminResponse(
                profile.getId(),
                profile.getUser().getId(),
                profile.getUser().getFirstName(),
                profile.getUser().getLastName(),
                profile.getUser().getEmail(),
                profile.getPhone(),
                profile.getEmail(),
                profile.getBudget(),
                profile.getPreferredBedroomsMin(),
                profile.getPreferredBedroomsMax(),
                profile.isPrefersPool(),
                profile.getPreferredLocationRating() == null ? null : profile.getPreferredLocationRating().name(),
                profile.getPreferredCommunityEnvironment() == null ? null : profile.getPreferredCommunityEnvironment().name(),
                profile.getPreferredSocialEnvironment() == null ? null : profile.getPreferredSocialEnvironment().name(),
                profile.getMaxDistanceHealthcare(),
                profile.getMaxDistanceEducation(),
                profile.getMaxDistanceRoads(),
                profile.isSeekingRoommate(),
                profile.getCleanlinessLevel() == null ? null : profile.getCleanlinessLevel().name(),
                profile.getSleepSchedule() == null ? null : profile.getSleepSchedule().name(),
                profile.getSmokingPreference() == null ? null : profile.getSmokingPreference().name(),
                profile.getPetsPreference() == null ? null : profile.getPetsPreference().name(),
                profile.getPreferredRoommateGender() == null ? null : profile.getPreferredRoommateGender().name(),
                profile.getDietaryPreference() == null ? null : profile.getDietaryPreference().name(),
                profile.isIdentityVerified(),
                profile.isIncomeVerified(),
                profile.isPastLandlordReferenceVerified(),
                guarantorAttached);
    }
}
