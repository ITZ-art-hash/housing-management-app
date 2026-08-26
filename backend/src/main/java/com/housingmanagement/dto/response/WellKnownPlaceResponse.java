package com.housingmanagement.dto.response;

import com.housingmanagement.entity.WellKnownPlace;

public record WellKnownPlaceResponse(
        Long id,
        String name,
        String description,
        Double latitude,
        Double longitude,
        String city,
        String state,
        String category
) {

    public static WellKnownPlaceResponse from(WellKnownPlace place) {
        return new WellKnownPlaceResponse(
                place.getId(),
                place.getName(),
                place.getDescription(),
                place.getLatitude(),
                place.getLongitude(),
                place.getCity(),
                place.getState(),
                place.getCategory().name());
    }
}
