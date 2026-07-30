package com.housingmanagement.dashboard;

import com.housingmanagement.analytics.AvgPriceByRangeResponse;
import com.housingmanagement.analytics.ConditionPriceCorrelationResponse;
import com.housingmanagement.analytics.OccupancyByBedroomsResponse;
import com.housingmanagement.analytics.PropertyAnalyticsService;
import com.housingmanagement.analytics.TopDemandedFeatureResponse;
import com.housingmanagement.dto.response.MatchResultResponse;
import com.housingmanagement.dto.response.PropertyResponse;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.enums.PriceRange;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.ScoreBucket;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.security.UserPrincipal;
import com.housingmanagement.service.MatchScoringEngine;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final PropertyRepository propertyRepository;
    private final PropertyAnalyticsService propertyAnalyticsService;
    private final DashboardAggregateProvider dashboardAggregateProvider;

    /**
     * The tenant x availableProperties match matrix is the expensive part of
     * this summary; it's computed and cached by {@link DashboardAggregateProvider}
     * (evicted whenever a property or tenant profile changes) since it's
     * shared across all callers and only filtered per-user afterwards.
     */
    public DashboardSummaryResponse getSummary() {
        DashboardAggregateProvider.Aggregate aggregate = dashboardAggregateProvider.compute();
        List<Property> allProperties = aggregate.allProperties();
        List<TenantProfile> allTenants = aggregate.allTenants();
        List<Property> availableProperties = aggregate.availableProperties();
        List<DashboardAggregateProvider.MatchPairResult> allPairs = aggregate.allPairs();

        DashboardKpisResponse kpis = buildKpis(allProperties, allTenants, availableProperties, allPairs);
        DashboardChartsResponse charts = buildCharts(allProperties, allPairs);
        List<String> insights = buildInsights(allProperties, kpis, charts);
        DashboardActivityResponse activity = buildActivity(allPairs);

        return new DashboardSummaryResponse(kpis, charts, insights, activity);
    }

    private DashboardKpisResponse buildKpis(List<Property> allProperties, List<TenantProfile> allTenants,
            List<Property> availableProperties, List<DashboardAggregateProvider.MatchPairResult> allPairs) {
        long total = allProperties.size();
        long rented = allProperties.stream().filter(p -> p.getStatus() == PropertyStatus.RENTED).count();
        long sold = allProperties.stream().filter(p -> p.getStatus() == PropertyStatus.SOLD).count();
        double occupancyRate = total == 0 ? 0.0 : (rented + sold) * 100.0 / total;

        BigDecimal averageRent = total == 0 ? BigDecimal.ZERO
                : allProperties.stream().map(Property::getPrice).reduce(BigDecimal.ZERO, BigDecimal::add)
                        .divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP);

        long highDemand = countHighDemandProperties(availableProperties);

        double averageMatchScore = allPairs.isEmpty() ? 0.0
                : allPairs.stream().mapToInt(DashboardAggregateProvider.MatchPairResult::totalScore).average().orElse(0.0);

        return new DashboardKpisResponse(total, allTenants.size(), averageRent, occupancyRate,
                availableProperties.size(), highDemand, averageMatchScore);
    }

    /**
     * Heuristic: a property counts as "high demand" if its bedroom count falls
     * within the most-common tenant-preferred bedroom range.
     */
    private long countHighDemandProperties(List<Property> availableProperties) {
        String bedroomRange = mostDemandedBedroomRange();
        if (bedroomRange == null) {
            return 0;
        }
        String[] parts = bedroomRange.split("-");
        int min = Integer.parseInt(parts[0]);
        int max = Integer.parseInt(parts[1]);
        return availableProperties.stream().filter(p -> p.getBedrooms() >= min && p.getBedrooms() <= max).count();
    }

    private String mostDemandedBedroomRange() {
        return propertyAnalyticsService.getTopDemandedFeatures().stream()
                .filter(f -> f.feature().equals("preferredBedroomRange") && f.value() != null)
                .map(TopDemandedFeatureResponse::value)
                .findFirst().orElse(null);
    }

    private DashboardChartsResponse buildCharts(List<Property> allProperties, List<DashboardAggregateProvider.MatchPairResult> allPairs) {
        List<AvgPriceByRangeResponse> priceDistribution = propertyAnalyticsService.getAvgPriceByRange();
        List<OccupancyByBedroomsResponse> bedroomsVsDemand = propertyAnalyticsService.getOccupancyByBedrooms();
        List<ConditionPriceCorrelationResponse> conditionDistribution = propertyAnalyticsService.getConditionVsPriceCorrelation();

        List<IntegrityBucketResponse> integrityDistribution = allProperties.stream()
                .collect(Collectors.groupingBy(p -> ScoreBucket.fromScore(p.getIntegrityScore()), Collectors.counting()))
                .entrySet().stream()
                .map(e -> new IntegrityBucketResponse(e.getKey().getLabel(), e.getValue()))
                .sorted(Comparator.comparing(IntegrityBucketResponse::bucket))
                .toList();

        List<LocationRatingBreakdownResponse> locationBreakdown = allProperties.stream()
                .collect(Collectors.groupingBy(p -> p.getLocationRating().name(), Collectors.counting()))
                .entrySet().stream()
                .map(e -> new LocationRatingBreakdownResponse(e.getKey(), e.getValue()))
                .toList();

        List<AccessibilityByPriceRangeResponse> accessibilityVsPrice = allProperties.stream()
                .collect(Collectors.groupingBy(p -> PriceRange.fromPrice(p.getPrice())))
                .entrySet().stream()
                .map(e -> new AccessibilityByPriceRangeResponse(
                        e.getKey().name(),
                        average(e.getValue(), Property::getDistanceToHealthcare),
                        average(e.getValue(), Property::getDistanceToEducation),
                        average(e.getValue(), Property::getDistanceToMajorRoads),
                        e.getValue().size()))
                .sorted(Comparator.comparing(AccessibilityByPriceRangeResponse::priceRange))
                .toList();

        List<MatchScoreBucketResponse> matchScoreDistribution = allPairs.stream()
                .collect(Collectors.groupingBy(p -> ScoreBucket.fromScore(p.totalScore()), Collectors.counting()))
                .entrySet().stream()
                .map(e -> new MatchScoreBucketResponse(e.getKey().getLabel(), e.getValue()))
                .sorted(Comparator.comparing(MatchScoreBucketResponse::bucket))
                .toList();

        List<MatchFactorContributionResponse> topMatchingFactors = allPairs.isEmpty() ? List.of()
                : MatchScoringEngine.CATEGORY_MAX_SCORES.entrySet().stream()
                        .map(e -> new MatchFactorContributionResponse(
                                e.getKey(),
                                allPairs.stream().mapToInt(p -> p.breakdown().get(e.getKey())).average().orElse(0.0),
                                e.getValue()))
                        .sorted(Comparator.comparingDouble((MatchFactorContributionResponse m) -> m.avgScore() / m.maxScore()).reversed())
                        .toList();

        return new DashboardChartsResponse(priceDistribution, bedroomsVsDemand, conditionDistribution,
                integrityDistribution, locationBreakdown, accessibilityVsPrice, matchScoreDistribution, topMatchingFactors);
    }

    private double average(List<Property> properties, Function<Property, Double> extractor) {
        return properties.stream().map(extractor).filter(java.util.Objects::nonNull)
                .mapToDouble(Double::doubleValue).average().orElse(0.0);
    }

    private List<String> buildInsights(List<Property> allProperties, DashboardKpisResponse kpis, DashboardChartsResponse charts) {
        AvgPriceByRangeResponse mostCommonRange = charts.priceDistribution().stream()
                .max(Comparator.comparingLong(AvgPriceByRangeResponse::propertyCount))
                .orElse(null);

        String mostCommonCondition = charts.conditionDistribution().stream()
                .max(Comparator.comparingLong(ConditionPriceCorrelationResponse::propertyCount))
                .map(ConditionPriceCorrelationResponse::conditionStatus)
                .orElse(null);

        Double avgIntegrity = allProperties.isEmpty() ? null
                : allProperties.stream().mapToInt(Property::getIntegrityScore).average().orElse(0.0);

        String topFactor = charts.topMatchingFactors().stream().findFirst()
                .map(MatchFactorContributionResponse::factor)
                .orElse(null);
        Double avgMatchScore = topFactor == null ? null : kpis.averageMatchScore();

        DashboardInsightBuilder.Inputs inputs = new DashboardInsightBuilder.Inputs(
                allProperties.size(),
                mostCommonRange == null ? null : mostCommonRange.priceRange(),
                mostCommonRange == null ? 0 : mostCommonRange.propertyCount(),
                mostDemandedBedroomRange(),
                kpis.occupancyRatePercent(),
                kpis.propertiesAvailableNow(),
                avgIntegrity,
                mostCommonCondition,
                avgMatchScore,
                topFactor);

        return DashboardInsightBuilder.buildInsights(inputs);
    }

    private DashboardActivityResponse buildActivity(List<DashboardAggregateProvider.MatchPairResult> allPairs) {
        List<PropertyResponse> recentlyAdded = propertyRepository.findTop5ByOrderByCreatedDateDesc().stream()
                .map(PropertyResponse::from).toList();
        List<PropertyResponse> renovationUpdates = propertyRepository.findTop5ByUnderRenovationTrueOrderByLastModifiedDateDesc().stream()
                .map(PropertyResponse::from).toList();

        return new DashboardActivityResponse(recentlyAdded, renovationUpdates, currentUserLatestMatch(allPairs));
    }

    private MatchResultResponse currentUserLatestMatch(List<DashboardAggregateProvider.MatchPairResult> allPairs) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication != null && authentication.getPrincipal() instanceof UserPrincipal principal)) {
            return null;
        }
        boolean isAdmin = principal.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));
        if (isAdmin) {
            return null;
        }
        return allPairs.stream()
                .filter(pair -> pair.tenantUserId().equals(principal.getId()))
                .max(Comparator.comparingInt(DashboardAggregateProvider.MatchPairResult::totalScore))
                .map(pair -> MatchResultResponse.of(pair.property(), pair.totalScore(), pair.breakdown()))
                .orElse(null);
    }
}
