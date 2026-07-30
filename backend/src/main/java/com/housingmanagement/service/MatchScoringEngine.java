package com.housingmanagement.service;

import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.SocialEnvironment;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Pure, stateless weighted match-scoring logic. Category weights sum to 100:
 * Budget 20, Location 17, Condition 13, Accessibility 13, Environment 9,
 * Amenities 13, Security 15. (Rebalanced from the original Budget 25/Location
 * 20/Condition 15/Accessibility 15/Environment 10/Amenities 15 split to make
 * room for the Security category — each original weight scaled down
 * proportionally rather than just tacking Security on top of 100.)
 */
public final class MatchScoringEngine {

    private static final int BUDGET_MAX = 20;
    private static final int LOCATION_MAX = 17;
    private static final int CONDITION_MAX = 13;
    private static final int ACCESSIBILITY_MAX = 13;
    private static final int ENVIRONMENT_MAX = 9;
    private static final int AMENITIES_MAX = 13;
    private static final int SECURITY_MAX = 15;

    public static final Map<String, Integer> CATEGORY_MAX_SCORES = Map.of(
            "budget", BUDGET_MAX,
            "location", LOCATION_MAX,
            "condition", CONDITION_MAX,
            "accessibility", ACCESSIBILITY_MAX,
            "environment", ENVIRONMENT_MAX,
            "amenities", AMENITIES_MAX,
            "security", SECURITY_MAX);

    private MatchScoringEngine() {
    }

    public static Map<String, Integer> scoreBreakdown(Property property, TenantProfile tenant, Double averageSafetyRating) {
        Map<String, Integer> breakdown = new LinkedHashMap<>();
        breakdown.put("budget", budgetScore(property, tenant));
        breakdown.put("location", locationScore(property, tenant));
        breakdown.put("condition", conditionScore(property));
        breakdown.put("accessibility", accessibilityScore(property, tenant));
        breakdown.put("environment", environmentScore(property, tenant));
        breakdown.put("amenities", amenitiesScore(property, tenant));
        breakdown.put("security", securityScore(property, averageSafetyRating));
        return breakdown;
    }

    public static int totalScore(Map<String, Integer> breakdown) {
        int total = breakdown.values().stream().mapToInt(Integer::intValue).sum();
        return Math.max(0, Math.min(100, total));
    }

    private static int budgetScore(Property property, TenantProfile tenant) {
        BigDecimal price = property.getPrice();
        BigDecimal budget = tenant.getBudget();
        if (budget.signum() <= 0) {
            return 0;
        }
        if (price.compareTo(budget) <= 0) {
            return BUDGET_MAX;
        }
        double overRatio = price.subtract(budget).divide(budget, 6, java.math.RoundingMode.HALF_UP).doubleValue();
        double score = BUDGET_MAX * (1 - overRatio / 0.5);
        return clamp(Math.round(score), BUDGET_MAX);
    }

    private static int locationScore(Property property, TenantProfile tenant) {
        LocationRating preferred = tenant.getPreferredLocationRating();
        if (preferred == null) {
            return LOCATION_MAX;
        }
        int diff = Math.abs(ordinal(property.getLocationRating()) - ordinal(preferred));
        return clamp(LOCATION_MAX - 10L * diff, LOCATION_MAX);
    }

    private static int conditionScore(Property property) {
        double statusFactor = switch (property.getConditionStatus()) {
            case EXCELLENT -> 1.0;
            case GOOD -> 0.6;
            case BAD -> 0.2;
        };
        double integrityFactor = property.getIntegrityScore() / 100.0;
        double score = CONDITION_MAX * (0.5 * statusFactor + 0.5 * integrityFactor);
        return clamp(Math.round(score), CONDITION_MAX);
    }

    private static int accessibilityScore(Property property, TenantProfile tenant) {
        int healthcare = distanceSubScore(property.getDistanceToHealthcare(), tenant.getMaxDistanceHealthcare());
        int education = distanceSubScore(property.getDistanceToEducation(), tenant.getMaxDistanceEducation());
        int roads = distanceSubScore(property.getDistanceToMajorRoads(), tenant.getMaxDistanceRoads());
        return clamp((long) (healthcare + education + roads), ACCESSIBILITY_MAX);
    }

    private static int distanceSubScore(Double distance, Double maxAllowed) {
        int subMax = 5;
        if (maxAllowed == null) {
            return subMax;
        }
        if (distance == null) {
            return subMax / 2;
        }
        if (distance <= maxAllowed) {
            return subMax;
        }
        if (maxAllowed <= 0) {
            return 0;
        }
        double score = subMax * (1 - (distance - maxAllowed) / maxAllowed);
        return clamp(Math.round(score), subMax);
    }

    private static int environmentScore(Property property, TenantProfile tenant) {
        int community = communityScore(property.getCommunityEnvironment(), tenant.getPreferredCommunityEnvironment());
        int social = socialScore(property.getSocialEnvironment(), tenant.getPreferredSocialEnvironment());
        return clamp((long) (community + social), ENVIRONMENT_MAX);
    }

    private static int communityScore(CommunityEnvironment actual, CommunityEnvironment preferred) {
        if (preferred == null) {
            return 5;
        }
        return actual == preferred ? 5 : 0;
    }

    private static int socialScore(SocialEnvironment actual, SocialEnvironment preferred) {
        if (preferred == null) {
            return 5;
        }
        int diff = Math.abs(ordinal(actual) - ordinal(preferred));
        return clamp(Math.round(5 - 2.5 * diff), 5);
    }

    private static int amenitiesScore(Property property, TenantProfile tenant) {
        int pool = poolScore(property, tenant);
        int bedrooms = bedroomsScore(property, tenant);
        return clamp((long) (pool + bedrooms), AMENITIES_MAX);
    }

    private static int poolScore(Property property, TenantProfile tenant) {
        if (!tenant.isPrefersPool()) {
            return 5;
        }
        return property.isHasPool() ? 5 : 0;
    }

    private static int securityScore(Property property, Double averageSafetyRating) {
        int rawScore = SecurityScoreCalculator.score(property, averageSafetyRating);
        return clamp(Math.round(SECURITY_MAX * (rawScore / 100.0)), SECURITY_MAX);
    }

    private static int bedroomsScore(Property property, TenantProfile tenant) {
        int bedMax = 10;
        int bedrooms = property.getBedrooms();
        int min = tenant.getPreferredBedroomsMin();
        int max = tenant.getPreferredBedroomsMax();
        if (bedrooms >= min && bedrooms <= max) {
            return bedMax;
        }
        int shortfall = Math.min(Math.abs(bedrooms - min), Math.abs(bedrooms - max));
        return clamp(bedMax - 3L * shortfall, bedMax);
    }

    private static int ordinal(LocationRating rating) {
        return switch (rating) {
            case BAD -> 0;
            case GOOD -> 1;
            case EXCELLENT -> 2;
        };
    }

    private static int ordinal(SocialEnvironment environment) {
        return switch (environment) {
            case UNFRIENDLY -> 0;
            case NEUTRAL -> 1;
            case FRIENDLY -> 2;
        };
    }

    private static int clamp(long value, int max) {
        return (int) Math.max(0, Math.min(max, value));
    }
}
