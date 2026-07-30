package com.housingmanagement.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GuarantorDocumentRequest(

        @NotBlank(message = "File name is required")
        @Size(max = 255, message = "File name must be at most 255 characters")
        String fileName,

        @NotBlank(message = "URL is required")
        @Size(max = 500, message = "URL must be at most 500 characters")
        String url,

        @Size(max = 255, message = "Public ID must be at most 255 characters")
        String publicId
) {
}
