package com.housingmanagement.dashboard;

import com.housingmanagement.dto.response.MatchResultResponse;
import com.housingmanagement.dto.response.PropertyResponse;

import java.util.List;

public record DashboardActivityResponse(
        List<PropertyResponse> recentlyAdded,
        List<PropertyResponse> renovationUpdates,
        MatchResultResponse yourLatestMatch
) {
}
