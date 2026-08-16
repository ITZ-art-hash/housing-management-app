package com.housingmanagement.dto.request;

import com.housingmanagement.enums.CleanlinessLevel;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.DietaryPreference;
import com.housingmanagement.enums.DrinkingPreference;
import com.housingmanagement.enums.GuestPolicy;
import com.housingmanagement.enums.HouseSocialVibe;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PetsPreference;
import com.housingmanagement.enums.PreferredRoommateGender;
import com.housingmanagement.enums.RoomArrangement;
import com.housingmanagement.enums.SleepSchedule;
import com.housingmanagement.enums.SmokingPreference;
import com.housingmanagement.enums.SocialEnvironment;
import com.housingmanagement.enums.WorkSchedule;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.LocalDate;

public record TenantProfileRequest(

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "\\d{10}", message = "Phone number must be exactly 10 digits")
        String phone,

        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        String email,

        @NotNull(message = "Budget is required")
        @DecimalMin(value = "0.0", message = "Budget must be zero or greater")
        BigDecimal budget,

        @NotNull(message = "Preferred minimum bedrooms is required")
        @Min(value = 1, message = "Preferred minimum bedrooms must be at least 1")
        Integer preferredBedroomsMin,

        @NotNull(message = "Preferred maximum bedrooms is required")
        @Min(value = 1, message = "Preferred maximum bedrooms must be at least 1")
        Integer preferredBedroomsMax,

        @NotNull(message = "Prefers pool is required")
        Boolean prefersPool,

        LocationRating preferredLocationRating,

        CommunityEnvironment preferredCommunityEnvironment,

        SocialEnvironment preferredSocialEnvironment,

        @DecimalMin(value = "0.0", message = "Max distance to healthcare must be zero or greater")
        Double maxDistanceHealthcare,

        @DecimalMin(value = "0.0", message = "Max distance to education must be zero or greater")
        Double maxDistanceEducation,

        @DecimalMin(value = "0.0", message = "Max distance to roads must be zero or greater")
        Double maxDistanceRoads,

        @NotNull(message = "Seeking roommate is required")
        Boolean seekingRoommate,

        CleanlinessLevel cleanlinessLevel,

        SleepSchedule sleepSchedule,

        SmokingPreference smokingPreference,

        PetsPreference petsPreference,

        PreferredRoommateGender preferredRoommateGender,

        DietaryPreference dietaryPreference,

        @Min(value = 18, message = "Preferred roommate minimum age must be at least 18")
        Integer preferredRoommateAgeMin,

        @Min(value = 18, message = "Preferred roommate maximum age must be at least 18")
        Integer preferredRoommateAgeMax,

        DrinkingPreference drinkingPreference,

        WorkSchedule workSchedule,

        GuestPolicy guestPolicy,

        HouseSocialVibe houseSocialVibe,

        @Min(value = 1, message = "Roommates needed must be at least 1")
        Integer roommatesNeeded,

        Boolean applyPreferencesToAllSpots,

        RoomArrangement roomArrangement,

        @Min(value = 0, message = "Personality openness must be at least 0")
        @Max(value = 100, message = "Personality openness must be at most 100")
        Integer personalityOpenness,

        @Min(value = 0, message = "Personality conscientiousness must be at least 0")
        @Max(value = 100, message = "Personality conscientiousness must be at most 100")
        Integer personalityConscientiousness,

        @Min(value = 0, message = "Personality extraversion must be at least 0")
        @Max(value = 100, message = "Personality extraversion must be at most 100")
        Integer personalityExtraversion,

        @Min(value = 0, message = "Personality agreeableness must be at least 0")
        @Max(value = 100, message = "Personality agreeableness must be at most 100")
        Integer personalityAgreeableness,

        @Min(value = 0, message = "Personality neuroticism must be at least 0")
        @Max(value = 100, message = "Personality neuroticism must be at most 100")
        Integer personalityNeuroticism,

        LocalDate moveInDate
) {
}
