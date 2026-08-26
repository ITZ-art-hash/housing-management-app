package com.housingmanagement.service;

import com.housingmanagement.dto.request.CreateInquiryRequest;
import com.housingmanagement.dto.request.RespondInquiryRequest;
import com.housingmanagement.dto.response.InquiryResponse;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.entity.Inquiry;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.InquiryStatus;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.InquiryRepository;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class InquiryService {

    private final InquiryRepository inquiryRepository;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    @Transactional
    public InquiryResponse createInquiry(CreateInquiryRequest request) {
        User tenant = currentUser();
        Property property = propertyRepository.findById(request.propertyId())
                .orElseThrow(() -> new ResourceNotFoundException("Property", "id", request.propertyId()));

        Inquiry inquiry = Inquiry.builder()
                .property(property)
                .tenant(tenant)
                .message(request.message())
                .status(InquiryStatus.NEW)
                .build();

        Inquiry saved = inquiryRepository.save(inquiry);
        log.info("Created inquiry id={} for property id={} by tenant id={}", saved.getId(), property.getId(), tenant.getId());
        return InquiryResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PagedResponse<InquiryResponse> getSentInquiries(Pageable pageable) {
        Long tenantId = currentUserId();
        return PagedResponse.from(inquiryRepository.findByTenant_IdOrderByCreatedDateDesc(tenantId, pageable)
                .map(InquiryResponse::from));
    }

    @Transactional(readOnly = true)
    public PagedResponse<InquiryResponse> getReceivedInquiries(Long propertyId, InquiryStatus status, Pageable pageable) {
        Long ownerId = currentUserId();
        Page<Inquiry> page;
        if (propertyId != null && status != null) {
            page = inquiryRepository.findByProperty_Owner_IdAndPropertyIdAndStatusOrderByCreatedDateDesc(
                    ownerId, propertyId, status, pageable);
        } else if (propertyId != null) {
            page = inquiryRepository.findByProperty_Owner_IdAndPropertyIdOrderByCreatedDateDesc(ownerId, propertyId, pageable);
        } else if (status != null) {
            page = inquiryRepository.findByProperty_Owner_IdAndStatusOrderByCreatedDateDesc(ownerId, status, pageable);
        } else {
            page = inquiryRepository.findByProperty_Owner_IdOrderByCreatedDateDesc(ownerId, pageable);
        }
        return PagedResponse.from(page.map(InquiryResponse::from));
    }

    @Transactional
    public InquiryResponse updateStatus(Long id, String status) {
        Inquiry inquiry = findOwnedByCurrentUserOrThrow(id);
        inquiry.setStatus(InquiryStatus.valueOf(status));
        log.info("Inquiry id={} status set to {}", id, status);
        return InquiryResponse.from(inquiry);
    }

    @Transactional
    public InquiryResponse respond(Long id, RespondInquiryRequest request) {
        Inquiry inquiry = findOwnedByCurrentUserOrThrow(id);
        inquiry.setResponseMessage(request.responseMessage());
        inquiry.setStatus(InquiryStatus.RESPONDED);
        inquiry.setRespondedAt(Instant.now());
        log.info("Inquiry id={} responded to", id);
        return InquiryResponse.from(inquiry);
    }

    // Admins have unrestricted access to every inquiry, same as PropertyService's
    // isOwnerOrAdmin/assertCanModify — managing (status/respond) an inquiry is no exception.
    private Inquiry findOwnedByCurrentUserOrThrow(Long id) {
        if (isAdmin()) {
            return inquiryRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Inquiry", "id", id));
        }
        Long ownerId = currentUserId();
        return inquiryRepository.findByIdAndProperty_Owner_Id(id, ownerId)
                .orElseGet(() -> {
                    if (inquiryRepository.existsById(id)) {
                        throw new AccessDeniedException("You do not have permission to manage this inquiry");
                    }
                    throw new ResourceNotFoundException("Inquiry", "id", id);
                });
    }

    private boolean isAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            return false;
        }
        return principal.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));
    }

    private Long currentUserId() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return principal.getId();
    }

    private User currentUser() {
        return userRepository.findById(currentUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUserId()));
    }
}
