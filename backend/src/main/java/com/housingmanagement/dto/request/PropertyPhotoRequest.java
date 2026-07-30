package com.housingmanagement.dto.request;

import com.housingmanagement.enums.PropertyPhotoCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PropertyPhotoRequest(

        @NotNull(message = "Category is required")
        PropertyPhotoCategory category,

        @Size(max = 100, message = "Custom label must be at most 100 characters")
        String customLabel,

        @NotBlank(message = "Photo URL is required")
        @Size(max = 500, message = "Photo URL must be at most 500 characters")
        String url,

        @NotBlank(message = "Cloudinary public ID is required")
        @Size(max = 255, message = "Cloudinary public ID must be at most 255 characters")
        String publicId
) {
}
