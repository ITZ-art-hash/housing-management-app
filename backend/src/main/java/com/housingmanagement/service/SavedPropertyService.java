package com.housingmanagement.service;

import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.SavedPropertyResponse;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.SavedProperty;
import com.housingmanagement.entity.User;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.SavedPropertyRepository;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class SavedPropertyService {

    private final SavedPropertyRepository savedPropertyRepository;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public PagedResponse<SavedPropertyResponse> getMySavedProperties(Pageable pageable) {
        Long tenantId = currentUserId();
        return PagedResponse.from(savedPropertyRepository.findByTenant_Id(tenantId, pageable)
                .map(SavedPropertyResponse::from));
    }

    @Transactional
    public SavedPropertyResponse saveProperty(Long propertyId) {
        Long tenantId = currentUserId();
        SavedProperty existing = savedPropertyRepository.findByTenant_IdAndProperty_Id(tenantId, propertyId).orElse(null);
        if (existing != null) {
            return SavedPropertyResponse.from(existing);
        }

        User tenant = userRepository.findById(tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", tenantId));
        Property property = propertyRepository.findById(propertyId)
                .orElseThrow(() -> new ResourceNotFoundException("Property", "id", propertyId));

        SavedProperty saved = savedPropertyRepository.save(SavedProperty.builder()
                .tenant(tenant)
                .property(property)
                .createdDate(Instant.now())
                .build());
        log.info("Tenant id={} saved property id={}", tenantId, propertyId);
        return SavedPropertyResponse.from(saved);
    }

    @Transactional
    public void unsaveProperty(Long propertyId) {
        Long tenantId = currentUserId();
        SavedProperty existing = savedPropertyRepository.findByTenant_IdAndProperty_Id(tenantId, propertyId)
                .orElseThrow(() -> new ResourceNotFoundException("SavedProperty", "propertyId", propertyId));
        savedPropertyRepository.delete(existing);
        log.info("Tenant id={} removed saved property id={}", tenantId, propertyId);
    }

    private Long currentUserId() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return principal.getId();
    }
}
