package com.housingmanagement.service;

import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.SocialEnvironment;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class MatchScoringEngineTest {

    private Property.PropertyBuilder baseProperty() {
        return Property.builder()
                .title("Test Property")
                .address("123 Main St")
                .city("Springfield")
                .state("IL")
                .zipCode("62701")
                .price(new BigDecimal("100000"))
                .bedrooms(3)
                .bathrooms(2)
                .areaSqft(1500)
                .status(PropertyStatus.AVAILABLE)
                .floors(1)
                .hasPool(false)
                .conditionStatus(ConditionStatus.GOOD)
                .integrityScore(60)
                .underRenovation(false)
                .locationRating(LocationRating.GOOD)
                .distanceToHealthcare(2.0)
                .distanceToEducation(2.0)
                .distanceToMajorRoads(2.0)
                .fireDepartmentResponseTime(5.0)
                .communityEnvironment(CommunityEnvironment.SILENT)
                .socialEnvironment(SocialEnvironment.NEUTRAL);
    }

    private TenantProfile.TenantProfileBuilder baseTenant() {
        return TenantProfile.builder()
                .budget(new BigDecimal("100000"))
                .preferredBedroomsMin(2)
                .preferredBedroomsMax(4)
                .prefersPool(false);
    }

    @Test
    void budgetScore_fullMarksWhenAtOrUnderBudget() {
        Property property = baseProperty().price(new BigDecimal("90000")).build();
        TenantProfile tenant = baseTenant().budget(new BigDecimal("100000")).build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        assertThat(breakdown.get("budget")).isEqualTo(25);
    }

    @Test
    void budgetScore_partialWhenTwentyFivePercentOverBudget() {
        Property property = baseProperty().price(new BigDecimal("125000")).build();
        TenantProfile tenant = baseTenant().budget(new BigDecimal("100000")).build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        assertThat(breakdown.get("budget")).isEqualTo(13);
    }

    @Test
    void budgetScore_zeroWhenTwoHundredPercentOverBudget() {
        Property property = baseProperty().price(new BigDecimal("300000")).build();
        TenantProfile tenant = baseTenant().budget(new BigDecimal("100000")).build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        assertThat(breakdown.get("budget")).isEqualTo(0);
    }

    @Test
    void locationScore_fullMarksWhenPreferenceIsNull() {
        Property property = baseProperty().locationRating(LocationRating.BAD).build();
        TenantProfile tenant = baseTenant().preferredLocationRating(null).build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        assertThat(breakdown.get("location")).isEqualTo(20);
    }

    @Test
    void locationScore_zeroWhenOppositeExtremes() {
        Property property = baseProperty().locationRating(LocationRating.BAD).build();
        TenantProfile tenant = baseTenant().preferredLocationRating(LocationRating.EXCELLENT).build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        assertThat(breakdown.get("location")).isEqualTo(0);
    }

    @Test
    void accessibilityScore_fullMarksAtOrUnderThreshold() {
        Property property = baseProperty()
                .distanceToHealthcare(5.0).distanceToEducation(3.0).distanceToMajorRoads(1.0).build();
        TenantProfile tenant = baseTenant()
                .maxDistanceHealthcare(5.0).maxDistanceEducation(3.0).maxDistanceRoads(1.0).build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        assertThat(breakdown.get("accessibility")).isEqualTo(15);
    }

    @Test
    void accessibilityScore_fullMarksWhenNoPreferenceSet() {
        Property property = baseProperty()
                .distanceToHealthcare(50.0).distanceToEducation(50.0).distanceToMajorRoads(50.0).build();
        TenantProfile tenant = baseTenant().build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        assertThat(breakdown.get("accessibility")).isEqualTo(15);
    }

    @Test
    void accessibilityScore_decaysWhenOverThreshold() {
        Property property = baseProperty()
                .distanceToHealthcare(10.0).distanceToEducation(3.0).distanceToMajorRoads(1.0).build();
        TenantProfile tenant = baseTenant()
                .maxDistanceHealthcare(5.0).maxDistanceEducation(3.0).maxDistanceRoads(1.0).build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        assertThat(breakdown.get("accessibility")).isLessThan(15);
    }

    @Test
    void amenitiesScore_bedroomsWithinRangeIsFullMarks() {
        Property property = baseProperty().bedrooms(3).build();
        TenantProfile tenant = baseTenant().preferredBedroomsMin(2).preferredBedroomsMax(4).build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        assertThat(breakdown.get("amenities")).isEqualTo(15);
    }

    @Test
    void amenitiesScore_poolMismatchLosesPoints() {
        Property property = baseProperty().hasPool(false).bedrooms(3).build();
        TenantProfile tenant = baseTenant().prefersPool(true).preferredBedroomsMin(2).preferredBedroomsMax(4).build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        assertThat(breakdown.get("amenities")).isEqualTo(10);
    }

    @Test
    void underRenovationFalse_ignoresStaleRenovationStage() {
        Property property = baseProperty().underRenovation(false)
                .renovationStage(com.housingmanagement.enums.RenovationStage.PLANNING).build();
        assertThat(property.isUnderRenovation()).isFalse();
    }

    @Test
    void totalScore_isBoundedAndEqualsSumOfBreakdown() {
        Property property = baseProperty().build();
        TenantProfile tenant = baseTenant().build();

        Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, null);
        int total = MatchScoringEngine.totalScore(breakdown);

        int sum = breakdown.values().stream().mapToInt(Integer::intValue).sum();
        assertThat(total).isEqualTo(sum);
        assertThat(total).isBetween(0, 100);
    }
}
