package com.housingmanagement.dto.request;

import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.RenovationStage;
import com.housingmanagement.enums.SocialEnvironment;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record PropertyRequest(

        @NotBlank(message = "Title is required")
        @Size(max = 150, message = "Title must be at most 150 characters")
        String title,

        @NotBlank(message = "Address is required")
        @Size(max = 255, message = "Address must be at most 255 characters")
        String address,

        @NotBlank(message = "City is required")
        @Size(max = 100, message = "City must be at most 100 characters")
        String city,

        @NotBlank(message = "State is required")
        @Size(max = 100, message = "State must be at most 100 characters")
        String state,

        @NotBlank(message = "Zip code is required")
        @Size(max = 20, message = "Zip code must be at most 20 characters")
        String zipCode,

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "\\d{10}", message = "Phone number must be exactly 10 digits")
        String phone,

        @NotNull(message = "Price is required")
        @DecimalMin(value = "0.0", inclusive = true, message = "Price must be zero or greater")
        BigDecimal price,

        @NotNull(message = "Bedrooms is required")
        @Min(value = 0, message = "Bedrooms must be zero or greater")
        Integer bedrooms,

        @NotNull(message = "Bathrooms is required")
        @Min(value = 0, message = "Bathrooms must be zero or greater")
        Integer bathrooms,

        @NotNull(message = "Area is required")
        @Min(value = 1, message = "Area must be greater than zero")
        Integer areaSqft,

        @NotNull(message = "Status is required")
        PropertyStatus status,

        @Size(max = 2000, message = "Description must be at most 2000 characters")
        String description,

        @NotNull(message = "Floors is required")
        @Min(value = 1, message = "Floors must be at least 1")
        Integer floors,

        @NotNull(message = "Has pool is required")
        Boolean hasPool,

        Integer yearBuilt,

        @NotNull(message = "Condition status is required")
        ConditionStatus conditionStatus,

        @NotNull(message = "Integrity score is required")
        @Min(value = 0, message = "Integrity score must be at least 0")
        @Max(value = 100, message = "Integrity score must be at most 100")
        Integer integrityScore,

        @NotNull(message = "Under renovation is required")
        Boolean underRenovation,

        RenovationStage renovationStage,

        @NotNull(message = "Location rating is required")
        LocationRating locationRating,

        @DecimalMin(value = "0.0", message = "Distance to healthcare must be zero or greater")
        Double distanceToHealthcare,

        @DecimalMin(value = "0.0", message = "Distance to education must be zero or greater")
        Double distanceToEducation,

        @DecimalMin(value = "0.0", message = "Distance to major roads must be zero or greater")
        Double distanceToMajorRoads,

        @DecimalMin(value = "0.0", message = "Fire department response time must be zero or greater")
        Double fireDepartmentResponseTime,

        @NotNull(message = "Community environment is required")
        CommunityEnvironment communityEnvironment,

        @NotNull(message = "Social environment is required")
        SocialEnvironment socialEnvironment,

        @NotNull(message = "Has security guard is required")
        Boolean hasSecurityGuard,

        @NotNull(message = "Has gated entry is required")
        Boolean hasGatedEntry,

        @NotNull(message = "Has CCTV is required")
        Boolean hasCctv,

        @NotNull(message = "Has biometric access is required")
        Boolean hasBiometricAccess,

        @NotNull(message = "Has intercom is required")
        Boolean hasIntercom,

        @NotNull(message = "Female-only floors is required")
        Boolean femaleOnlyFloors,

        @NotNull(message = "Visitor logging policy is required")
        Boolean visitorLoggingPolicy,

        @DecimalMin(value = "0.0", message = "Maintenance fee must be zero or greater")
        BigDecimal maintenanceFee,

        @DecimalMin(value = "0.0", message = "HOA fee must be zero or greater")
        BigDecimal hoaFee,

        @DecimalMin(value = "0.0", message = "Estimated utilities must be zero or greater")
        BigDecimal estimatedUtilities,

        @DecimalMin(value = "0.0", message = "Security deposit must be zero or greater")
        BigDecimal securityDeposit,

        @DecimalMin(value = "-90.0", message = "Latitude must be between -90 and 90")
        @DecimalMax(value = "90.0", message = "Latitude must be between -90 and 90")
        Double latitude,

        @DecimalMin(value = "-180.0", message = "Longitude must be between -180 and 180")
        @DecimalMax(value = "180.0", message = "Longitude must be between -180 and 180")
        Double longitude
) {
}
