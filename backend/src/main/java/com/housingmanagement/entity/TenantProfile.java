package com.housingmanagement.entity;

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
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "tenant_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TenantProfile extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "phone", length = 10)
    private String phone;

    @Column(name = "email", length = 255)
    private String email;

    @Column(name = "budget", nullable = false, precision = 12, scale = 2)
    private BigDecimal budget;

    @Column(name = "preferred_bedrooms_min", nullable = false)
    private Integer preferredBedroomsMin;

    @Column(name = "preferred_bedrooms_max", nullable = false)
    private Integer preferredBedroomsMax;

    @Column(name = "prefers_pool", nullable = false)
    private boolean prefersPool;

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_location_rating", length = 20)
    private LocationRating preferredLocationRating;

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_community_environment", length = 20)
    private CommunityEnvironment preferredCommunityEnvironment;

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_social_environment", length = 20)
    private SocialEnvironment preferredSocialEnvironment;

    @Column(name = "max_distance_healthcare")
    private Double maxDistanceHealthcare;

    @Column(name = "max_distance_education")
    private Double maxDistanceEducation;

    @Column(name = "max_distance_roads")
    private Double maxDistanceRoads;

    @Column(name = "seeking_roommate", nullable = false)
    private boolean seekingRoommate;

    @Enumerated(EnumType.STRING)
    @Column(name = "cleanliness_level", length = 20)
    private CleanlinessLevel cleanlinessLevel;

    @Enumerated(EnumType.STRING)
    @Column(name = "sleep_schedule", length = 20)
    private SleepSchedule sleepSchedule;

    @Enumerated(EnumType.STRING)
    @Column(name = "smoking_preference", length = 20)
    private SmokingPreference smokingPreference;

    @Enumerated(EnumType.STRING)
    @Column(name = "pets_preference", length = 20)
    private PetsPreference petsPreference;

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_roommate_gender", length = 20)
    private PreferredRoommateGender preferredRoommateGender;

    @Enumerated(EnumType.STRING)
    @Column(name = "dietary_preference", length = 20)
    private DietaryPreference dietaryPreference;

    @Column(name = "preferred_roommate_age_min")
    private Integer preferredRoommateAgeMin;

    @Column(name = "preferred_roommate_age_max")
    private Integer preferredRoommateAgeMax;

    @Enumerated(EnumType.STRING)
    @Column(name = "drinking_preference", length = 20)
    private DrinkingPreference drinkingPreference;

    @Enumerated(EnumType.STRING)
    @Column(name = "work_schedule", length = 20)
    private WorkSchedule workSchedule;

    @Enumerated(EnumType.STRING)
    @Column(name = "guest_policy", length = 30)
    private GuestPolicy guestPolicy;

    @Enumerated(EnumType.STRING)
    @Column(name = "house_social_vibe", length = 30)
    private HouseSocialVibe houseSocialVibe;

    @Column(name = "roommates_needed")
    private Integer roommatesNeeded;

    @Column(name = "apply_preferences_to_all_spots")
    private Boolean applyPreferencesToAllSpots;

    @Enumerated(EnumType.STRING)
    @Column(name = "room_arrangement", length = 30)
    private RoomArrangement roomArrangement;

    @Column(name = "personality_openness")
    private Integer personalityOpenness;

    @Column(name = "personality_conscientiousness")
    private Integer personalityConscientiousness;

    @Column(name = "personality_extraversion")
    private Integer personalityExtraversion;

    @Column(name = "personality_agreeableness")
    private Integer personalityAgreeableness;

    @Column(name = "personality_neuroticism")
    private Integer personalityNeuroticism;

    @Column(name = "identity_verified", nullable = false)
    private boolean identityVerified;

    @Column(name = "income_verified", nullable = false)
    private boolean incomeVerified;

    @Column(name = "past_landlord_reference_verified", nullable = false)
    private boolean pastLandlordReferenceVerified;

    @Column(name = "move_in_date")
    private LocalDate moveInDate;
}
