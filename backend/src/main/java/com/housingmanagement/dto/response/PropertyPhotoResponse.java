package com.housingmanagement.dto.response;

import com.housingmanagement.entity.PropertyPhoto;

public record PropertyPhotoResponse(
        Long id,
        String category,
        String customLabel,
        String url,
        Integer sortOrder
) {

    public static PropertyPhotoResponse from(PropertyPhoto photo) {
        return new PropertyPhotoResponse(
                photo.getId(),
                photo.getCategory().name(),
                photo.getCustomLabel(),
                photo.getUrl(),
                photo.getSortOrder());
    }
}
