package com.housingmanagement.dashboard;

import java.util.ArrayList;
import java.util.List;

/**
 * Pure, stateless derivation of plain-English dashboard insights from
 * already-computed KPI/chart values. Deliberately takes no repository
 * dependency so it's unit-testable without a Spring context.
 */
public final class DashboardInsightBuilder {

    private DashboardInsightBuilder() {
    }

    public record Inputs(
            long totalProperties,
            String mostCommonPriceRange,
            long mostCommonPriceRangeCount,
            String mostDemandedBedroomRange,
            double occupancyRatePercent,
            long propertiesAvailableNow,
            Double averageIntegrityScore,
            String mostCommonConditionStatus,
            Double averageMatchScore,
            String topMatchingFactor
    ) {
    }

    public static List<String> buildInsights(Inputs in) {
        List<String> insights = new ArrayList<>();

        if (in.totalProperties() > 0 && in.mostCommonPriceRange() != null) {
            insights.add("Most properties fall in the %s price range (%d properties)."
                    .formatted(humanizePriceRange(in.mostCommonPriceRange()), in.mostCommonPriceRangeCount()));
        }

        if (in.mostDemandedBedroomRange() != null) {
            insights.add("%s bedroom homes are the most in-demand among tenants."
                    .formatted(in.mostDemandedBedroomRange()));
        }

        if (in.totalProperties() > 0) {
            insights.add("%.0f%% of properties are currently occupied, leaving %d available for new tenants."
                    .formatted(in.occupancyRatePercent(), in.propertiesAvailableNow()));
        }

        if (in.averageIntegrityScore() != null && in.mostCommonConditionStatus() != null) {
            insights.add("The average property integrity score is %.0f, with most properties rated '%s' condition."
                    .formatted(in.averageIntegrityScore(), in.mostCommonConditionStatus()));
        }

        if (in.averageMatchScore() != null && in.topMatchingFactor() != null) {
            insights.add("The average tenant-property match score is %.0f/100, driven mainly by %s fit."
                    .formatted(in.averageMatchScore(), in.topMatchingFactor()));
        }

        return insights;
    }

    private static String humanizePriceRange(String range) {
        return switch (range) {
            case "RANGE_0_50K" -> "₹0-₹50K";
            case "RANGE_50_100K" -> "₹50K-₹100K";
            case "RANGE_100_200K" -> "₹100K-₹200K";
            case "RANGE_200_500K" -> "₹200K-₹500K";
            case "RANGE_500K_PLUS" -> "₹500K+";
            default -> range;
        };
    }
}
