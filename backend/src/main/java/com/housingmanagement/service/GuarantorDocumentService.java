package com.housingmanagement.service;

import com.housingmanagement.dto.request.GuarantorDocumentRequest;
import com.housingmanagement.dto.response.GuarantorDocumentResponse;
import com.housingmanagement.entity.GuarantorDocument;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.GuarantorDocumentRepository;
import com.housingmanagement.repository.TenantProfileRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class GuarantorDocumentService {

    private final GuarantorDocumentRepository guarantorDocumentRepository;
    private final TenantProfileRepository tenantProfileRepository;

    @Transactional(readOnly = true)
    public List<GuarantorDocumentResponse> listDocuments(Long tenantProfileId) {
        TenantProfile tenant = findTenantOrThrow(tenantProfileId);
        assertSelfOrAdmin(tenant);
        return guarantorDocumentRepository.findByTenantProfileIdOrderByCreatedDateDesc(tenantProfileId).stream()
                .map(GuarantorDocumentResponse::from)
                .toList();
    }

    @Transactional
    public GuarantorDocumentResponse addDocument(Long tenantProfileId, GuarantorDocumentRequest request) {
        TenantProfile tenant = findTenantOrThrow(tenantProfileId);
        assertSelfOrAdmin(tenant);

        GuarantorDocument document = GuarantorDocument.builder()
                .tenantProfile(tenant)
                .fileName(request.fileName())
                .url(request.url())
                .publicId(request.publicId())
                .build();

        GuarantorDocument saved = guarantorDocumentRepository.save(document);
        log.info("Added guarantor document id={} for tenantProfileId={}", saved.getId(), tenantProfileId);
        return GuarantorDocumentResponse.from(saved);
    }

    @Transactional
    public void deleteDocument(Long tenantProfileId, Long documentId) {
        TenantProfile tenant = findTenantOrThrow(tenantProfileId);
        assertSelfOrAdmin(tenant);

        GuarantorDocument document = guarantorDocumentRepository.findByIdAndTenantProfileId(documentId, tenantProfileId)
                .orElseThrow(() -> new ResourceNotFoundException("GuarantorDocument", "id", documentId));

        document.setDeleted(true);
        log.info("Deleted guarantor document id={} for tenantProfileId={}", documentId, tenantProfileId);
    }

    private TenantProfile findTenantOrThrow(Long tenantProfileId) {
        return tenantProfileRepository.findById(tenantProfileId)
                .orElseThrow(() -> new ResourceNotFoundException("TenantProfile", "id", tenantProfileId));
    }

    private void assertSelfOrAdmin(TenantProfile tenant) {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();

        boolean isAdmin = principal.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));

        if (!isAdmin && !tenant.getUser().getId().equals(principal.getId())) {
            throw new BadRequestException("You cannot manage another tenant's guarantor documents");
        }
    }
}
