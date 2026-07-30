package com.housingmanagement.dashboard;

import com.housingmanagement.analytics.AvgPriceByRangeResponse;
import com.housingmanagement.analytics.ConditionPriceCorrelationResponse;
import com.housingmanagement.analytics.OccupancyByBedroomsResponse;

import java.util.List;

public record DashboardChartsResponse(
        List<AvgPriceByRangeResponse> priceDistribution,
        List<OccupancyByBedroomsResponse> bedroomsVsDemand,
        List<ConditionPriceCorrelationResponse> conditionDistribution,
        List<IntegrityBucketResponse> integrityScoreDistribution,
        List<LocationRatingBreakdownResponse> locationRatingBreakdown,
        List<AccessibilityByPriceRangeResponse> accessibilityVsPrice,
        List<MatchScoreBucketResponse> matchScoreDistribution,
        List<MatchFactorContributionResponse> topMatchingFactors
) {
}
