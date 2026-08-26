package com.housingmanagement.analytics;

public record ViewsTimeseriesPointResponse(
        String date,
        long views
) {
}
