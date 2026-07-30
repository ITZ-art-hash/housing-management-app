package com.housingmanagement.dashboard;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DashboardInsightBuilderTest {

    @Test
    void buildInsights_allDataPresent_returnsFiveInsights() {
        var inputs = new DashboardInsightBuilder.Inputs(
                10, "RANGE_50_100K", 4,
                "2-4",
                70.0, 3,
                65.0, "GOOD",
                72.0, "budget");

        List<String> insights = DashboardInsightBuilder.buildInsights(inputs);

        assertThat(insights).hasSize(5);
        assertThat(insights.get(0)).contains("₹50K-₹100K").contains("4 properties");
        assertThat(insights.get(1)).contains("2-4 bedroom homes");
        assertThat(insights.get(2)).contains("70%").contains("3 available");
        assertThat(insights.get(3)).contains("65").contains("'GOOD'");
        assertThat(insights.get(4)).contains("72/100").contains("budget");
    }

    @Test
    void buildInsights_noProperties_skipsPriceAndOccupancyInsights() {
        var inputs = new DashboardInsightBuilder.Inputs(
                0, null, 0,
                null,
                0.0, 0,
                null, null,
                null, null);

        List<String> insights = DashboardInsightBuilder.buildInsights(inputs);

        assertThat(insights).isEmpty();
    }

    @Test
    void buildInsights_noTenants_skipsBedroomAndMatchInsightsOnly() {
        var inputs = new DashboardInsightBuilder.Inputs(
                5, "RANGE_0_50K", 5,
                null,
                40.0, 3,
                55.0, "BAD",
                null, null);

        List<String> insights = DashboardInsightBuilder.buildInsights(inputs);

        assertThat(insights).hasSize(3);
        assertThat(insights).noneMatch(i -> i.contains("bedroom homes"));
        assertThat(insights).noneMatch(i -> i.contains("match score"));
    }
}
