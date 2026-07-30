package com.housingmanagement.service;

import com.housingmanagement.dto.response.MatchResultResponse;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.SafetyReviewRepository;
import com.housingmanagement.repository.TenantProfileRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class MatchingService {

    private final TenantProfileRepository tenantProfileRepository;
    private final PropertyRepository propertyRepository;
    private final SafetyReviewRepository safetyReviewRepository;

    @Transactional(readOnly = true)
    public List<MatchResultResponse> getMatches(Long tenantId) {
        TenantProfile tenant = tenantProfileRepository.findById(tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("TenantProfile", "id", tenantId));

        assertSelfOrAdmin(tenant);

        List<Property> properties = propertyRepository.findAllByStatus(PropertyStatus.AVAILABLE);
        List<Long> propertyIds = properties.stream().map(Property::getId).toList();
        Map<Long, SafetyReviewRepository.PropertySafetyAggregate> safetyByPropertyId = propertyIds.isEmpty()
                ? Map.of()
                : safetyReviewRepository.aggregateByPropertyIds(propertyIds).stream()
                        .collect(Collectors.toMap(SafetyReviewRepository.PropertySafetyAggregate::getPropertyId, a -> a));

        return properties.stream()
                .map(property -> {
                    SafetyReviewRepository.PropertySafetyAggregate aggregate = safetyByPropertyId.get(property.getId());
                    Double avgSafetyRating = aggregate == null ? null : aggregate.getAvgRating();
                    long reviewCount = aggregate == null ? 0L : aggregate.getReviewCount();
                    Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, avgSafetyRating);
                    int score = MatchScoringEngine.totalScore(breakdown);
                    return MatchResultResponse.of(property, score, breakdown, avgSafetyRating, reviewCount);
                })
                .sorted((a, b) -> Integer.compare(b.matchScore(), a.matchScore()))
                .collect(Collectors.toList());
    }

    private void assertSelfOrAdmin(TenantProfile tenant) {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();

        boolean isAdmin = principal.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));

        if (!isAdmin && !tenant.getUser().getId().equals(principal.getId())) {
            throw new BadRequestException("You cannot view matches for another tenant's profile");
        }
    }
}
