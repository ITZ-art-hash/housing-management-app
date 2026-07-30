package com.housingmanagement.dto.response;

public record GeocodeResultResponse(
        Double latitude,
        Double longitude,
        String displayName
) {
}
