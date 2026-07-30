package com.housingmanagement.dashboard;

import java.util.List;

public record DashboardSummaryResponse(
        DashboardKpisResponse kpis,
        DashboardChartsResponse charts,
        List<String> insights,
        DashboardActivityResponse recentActivity
) {
}
