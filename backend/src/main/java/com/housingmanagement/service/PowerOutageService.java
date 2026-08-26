package com.housingmanagement.service;

import com.housingmanagement.dto.request.ReportOutageRequest;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.PowerOutageResponse;
import com.housingmanagement.entity.PowerOutage;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.OutageStatus;
import com.housingmanagement.enums.PowerBackupType;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.PowerOutageRepository;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class PowerOutageService {

    private final PowerOutageRepository powerOutageRepository;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    @Transactional
    public PowerOutageResponse reportOutage(Long propertyId, ReportOutageRequest request) {
        Property property = findPropertyOrThrow(propertyId);
        assertCanManage(property);

        return powerOutageRepository.findFirstByProperty_IdAndStatus(propertyId, OutageStatus.ACTIVE)
                .map(PowerOutageResponse::from)
                .orElseGet(() -> {
                    PowerOutage outage = PowerOutage.builder()
                            .property(property)
                            .startedAt(Instant.now())
                            .reportedBy(currentUser())
                            .status(OutageStatus.ACTIVE)
                            .powerBackupUsed(parsePowerBackupType(request.powerBackupUsed()))
                            .notes(request.notes())
                            .build();
                    PowerOutage saved = powerOutageRepository.save(outage);
                    log.info("Reported power outage id={} for property id={}", saved.getId(), propertyId);
                    return PowerOutageResponse.from(saved);
                });
    }

    @Transactional
    public PowerOutageResponse resolveOutage(Long propertyId, Long outageId) {
        Property property = findPropertyOrThrow(propertyId);
        assertCanManage(property);
        PowerOutage outage = powerOutageRepository.findById(outageId)
                .filter(o -> o.getProperty().getId().equals(propertyId))
                .orElseThrow(() -> new ResourceNotFoundException("PowerOutage", "id", outageId));

        if (outage.getStatus() != OutageStatus.ACTIVE) {
            throw new BadRequestException("This outage is not active");
        }

        Instant endedAt = Instant.now();
        outage.setEndedAt(endedAt);
        outage.setDurationMinutes((int) Duration.between(outage.getStartedAt(), endedAt).toMinutes());
        outage.setStatus(OutageStatus.RESOLVED);
        log.info("Resolved power outage id={} for property id={}", outageId, propertyId);
        return PowerOutageResponse.from(outage);
    }

    @Transactional(readOnly = true)
    public PowerOutageResponse getActiveOutage(Long propertyId) {
        Property property = findPropertyOrThrow(propertyId);
        assertCanManage(property);
        return powerOutageRepository.findFirstByProperty_IdAndStatus(propertyId, OutageStatus.ACTIVE)
                .map(PowerOutageResponse::from)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public PagedResponse<PowerOutageResponse> getOutageHistory(Long propertyId, Pageable pageable) {
        Property property = findPropertyOrThrow(propertyId);
        assertCanManage(property);
        return PagedResponse.from(powerOutageRepository
                .findByProperty_IdOrderByStartedAtDesc(propertyId, pageable)
                .map(PowerOutageResponse::from));
    }

    private PowerBackupType parsePowerBackupType(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return PowerBackupType.valueOf(value);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid power backup type: " + value);
        }
    }

    private Property findPropertyOrThrow(Long propertyId) {
        return propertyRepository.findById(propertyId)
                .orElseThrow(() -> new ResourceNotFoundException("Property", "id", propertyId));
    }

    private void assertCanManage(Property property) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication != null && authentication.getPrincipal() instanceof UserPrincipal principal)) {
            throw new AccessDeniedException("You do not have permission to manage outages for this property");
        }
        boolean admin = principal.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));
        boolean owner = property.getOwner() != null && property.getOwner().getId().equals(principal.getId());
        if (!admin && !owner) {
            throw new AccessDeniedException("You do not have permission to manage outages for this property");
        }
    }

    private User currentUser() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", principal.getId()));
    }
}
