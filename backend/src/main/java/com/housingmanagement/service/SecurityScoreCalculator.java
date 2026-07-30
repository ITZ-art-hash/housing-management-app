package com.housingmanagement.service;

import com.housingmanagement.entity.Property;

/**
 * Pure, stateless "how safe does this property look" scoring, 0-100:
 * Security badges (guard/gated/CCTV/biometric/intercom) 50, policy filters
 * (female-only floors, visitor logging) 10, fire department response time 20,
 * average tenant safety-review rating 20 (defaults to a neutral mid-score
 * when a property has no reviews yet, so lack of reviews isn't penalized).
 */
public final class SecurityScoreCalculator {

    private static final int BADGE_MAX = 50;
    private static final int POLICY_MAX = 10;
    private static final int FIRE_RESPONSE_MAX = 20;
    private static final int REVIEW_MAX = 20;

    private static final double FIRE_RESPONSE_FULL_MARKS_MINUTES = 5.0;
    private static final double FIRE_RESPONSE_ZERO_MARKS_MINUTES = 20.0;

    private SecurityScoreCalculator() {
    }

    public static int score(Property property, Double averageSafetyRating) {
        int badgeScore = badgeScore(property);
        int policyScore = policyScore(property);
        int fireScore = fireResponseScore(property.getFireDepartmentResponseTime());
        int reviewScore = reviewScore(averageSafetyRating);
        int total = badgeScore + policyScore + fireScore + reviewScore;
        return Math.max(0, Math.min(100, total));
    }

    private static int badgeScore(Property property) {
        int count = 0;
        if (property.isHasSecurityGuard()) count++;
        if (property.isHasGatedEntry()) count++;
        if (property.isHasCctv()) count++;
        if (property.isHasBiometricAccess()) count++;
        if (property.isHasIntercom()) count++;
        return (int) Math.round(BADGE_MAX * (count / 5.0));
    }

    private static int policyScore(Property property) {
        int count = 0;
        if (property.isFemaleOnlyFloors()) count++;
        if (property.isVisitorLoggingPolicy()) count++;
        return (int) Math.round(POLICY_MAX * (count / 2.0));
    }

    private static int fireResponseScore(Double minutes) {
        if (minutes == null) {
            return FIRE_RESPONSE_MAX / 2;
        }
        if (minutes <= FIRE_RESPONSE_FULL_MARKS_MINUTES) {
            return FIRE_RESPONSE_MAX;
        }
        if (minutes >= FIRE_RESPONSE_ZERO_MARKS_MINUTES) {
            return 0;
        }
        double ratio = 1 - (minutes - FIRE_RESPONSE_FULL_MARKS_MINUTES)
                / (FIRE_RESPONSE_ZERO_MARKS_MINUTES - FIRE_RESPONSE_FULL_MARKS_MINUTES);
        return (int) Math.round(FIRE_RESPONSE_MAX * ratio);
    }

    private static int reviewScore(Double averageSafetyRating) {
        if (averageSafetyRating == null) {
            return REVIEW_MAX / 2;
        }
        double clamped = Math.max(0, Math.min(5, averageSafetyRating));
        return (int) Math.round(REVIEW_MAX * (clamped / 5.0));
    }
}
