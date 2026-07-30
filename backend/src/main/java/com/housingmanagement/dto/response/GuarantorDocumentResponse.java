package com.housingmanagement.dto.response;

import com.housingmanagement.entity.GuarantorDocument;

import java.time.LocalDateTime;

public record GuarantorDocumentResponse(
        Long id,
        Long tenantProfileId,
        String fileName,
        String url,
        LocalDateTime createdDate
) {

    public static GuarantorDocumentResponse from(GuarantorDocument document) {
        return new GuarantorDocumentResponse(
                document.getId(),
                document.getTenantProfile().getId(),
                document.getFileName(),
                document.getUrl(),
                document.getCreatedDate());
    }
}
