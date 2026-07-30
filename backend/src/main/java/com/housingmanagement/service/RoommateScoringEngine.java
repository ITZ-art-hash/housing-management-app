package com.housingmanagement.service;

import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.enums.CleanlinessLevel;
import com.housingmanagement.enums.PetsPreference;
import com.housingmanagement.enums.SleepSchedule;
import com.housingmanagement.enums.SmokingPreference;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Pure, stateless weighted roommate-compatibility scoring between two tenant
 * profiles, 0-100: Budget fit 40, Cleanliness 20, Sleep schedule 20,
 * Smoking 10, Pets 10. Any lifestyle field left unset by either side is
 * treated as "no stated conflict" (full marks for that category) rather than
 * penalized, since those fields are optional.
 */
public final class RoommateScoringEngine {

    private static final int BUDGET_MAX = 40;
    private static final int CLEANLINESS_MAX = 20;
    private static final int SLEEP_MAX = 20;
    private static final int SMOKING_MAX = 10;
    private static final int PETS_MAX = 10;

    public static final Map<String, Integer> CATEGORY_MAX_SCORES = Map.of(
            "budget", BUDGET_MAX,
            "cleanliness", CLEANLINESS_MAX,
            "sleepSchedule", SLEEP_MAX,
            "smoking", SMOKING_MAX,
            "pets", PETS_MAX);

    private RoommateScoringEngine() {
    }

    public static Map<String, Integer> scoreBreakdown(TenantProfile self, TenantProfile candidate) {
        Map<String, Integer> breakdown = new LinkedHashMap<>();
        breakdown.put("budget", budgetScore(self, candidate));
        breakdown.put("cleanliness", cleanlinessScore(self, candidate));
        breakdown.put("sleepSchedule", sleepScheduleScore(self, candidate));
        breakdown.put("smoking", smokingScore(self, candidate));
        breakdown.put("pets", petsScore(self, candidate));
        return breakdown;
    }

    public static int totalScore(Map<String, Integer> breakdown) {
        int total = breakdown.values().stream().mapToInt(Integer::intValue).sum();
        return Math.max(0, Math.min(100, total));
    }

    private static int budgetScore(TenantProfile self, TenantProfile candidate) {
        BigDecimal a = self.getBudget();
        BigDecimal b = candidate.getBudget();
        BigDecimal larger = a.max(b);
        if (larger.signum() <= 0) {
            return BUDGET_MAX;
        }
        double ratio = a.subtract(b).abs().divide(larger, 6, RoundingMode.HALF_UP).doubleValue();
        double score = BUDGET_MAX * (1 - ratio / 0.5);
        return clamp(Math.round(score), BUDGET_MAX);
    }

    private static int cleanlinessScore(TenantProfile self, TenantProfile candidate) {
        CleanlinessLevel a = self.getCleanlinessLevel();
        CleanlinessLevel b = candidate.getCleanlinessLevel();
        if (a == null || b == null) {
            return CLEANLINESS_MAX;
        }
        int diff = Math.abs(ordinal(a) - ordinal(b));
        return clamp(CLEANLINESS_MAX - 10L * diff, CLEANLINESS_MAX);
    }

    private static int sleepScheduleScore(TenantProfile self, TenantProfile candidate) {
        SleepSchedule a = self.getSleepSchedule();
        SleepSchedule b = candidate.getSleepSchedule();
        if (a == null || b == null || a == SleepSchedule.FLEXIBLE || b == SleepSchedule.FLEXIBLE || a == b) {
            return SLEEP_MAX;
        }
        return 0;
    }

    private static int smokingScore(TenantProfile self, TenantProfile candidate) {
        SmokingPreference a = self.getSmokingPreference();
        SmokingPreference b = candidate.getSmokingPreference();
        if (a == null || b == null || a == SmokingPreference.NO_PREFERENCE || b == SmokingPreference.NO_PREFERENCE || a == b) {
            return SMOKING_MAX;
        }
        return 0;
    }

    private static int petsScore(TenantProfile self, TenantProfile candidate) {
        PetsPreference a = self.getPetsPreference();
        PetsPreference b = candidate.getPetsPreference();
        if (a == null || b == null || a == PetsPreference.PET_FRIENDLY || b == PetsPreference.PET_FRIENDLY || a == b) {
            return PETS_MAX;
        }
        return 0;
    }

    private static int ordinal(CleanlinessLevel level) {
        return switch (level) {
            case TIDY -> 0;
            case AVERAGE -> 1;
            case RELAXED -> 2;
        };
    }

    private static int clamp(long value, int max) {
        return (int) Math.max(0, Math.min(max, value));
    }
}
