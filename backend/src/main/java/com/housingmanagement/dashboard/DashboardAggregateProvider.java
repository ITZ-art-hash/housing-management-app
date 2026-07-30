package com.housingmanagement.dashboard;

import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.SafetyReviewRepository;
import com.housingmanagement.repository.TenantProfileRepository;
import com.housingmanagement.service.MatchScoringEngine;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Computes the tenant x available-property match matrix behind the dashboard
 * summary and caches it. The matrix itself isn't user-specific -
 * {@link DashboardService} filters it per-caller afterwards - so a single
 * shared cache entry is safe. {@code tenantUserId} is captured here (while
 * the originating transaction is still open) rather than read later via
 * {@code tenant.getUser().getId()}, since {@link TenantProfile#getUser()} is
 * lazy and a cached entry may be read back outside the transaction that
 * created it. The cache is evicted whenever a property or tenant profile
 * changes (see {@code @CacheEvict} on PropertyService/TenantProfileService).
 */
@Component
@RequiredArgsConstructor
public class DashboardAggregateProvider {

    private final PropertyRepository propertyRepository;
    private final TenantProfileRepository tenantProfileRepository;
    private final SafetyReviewRepository safetyReviewRepository;

    public record MatchPairResult(Long tenantUserId, Property property, int totalScore, Map<String, Integer> breakdown) {
    }

    public record Aggregate(List<Property> allProperties, List<TenantProfile> allTenants,
                             List<Property> availableProperties, List<MatchPairResult> allPairs) {
    }

    @Transactional(readOnly = true)
    @Cacheable("dashboardAggregate")
    public Aggregate compute() {
        List<Property> allProperties = propertyRepository.findAll();
        List<TenantProfile> allTenants = tenantProfileRepository.findAll();
        List<Property> availableProperties = allProperties.stream()
                .filter(p -> p.getStatus() == PropertyStatus.AVAILABLE)
                .toList();

        List<Long> availablePropertyIds = availableProperties.stream().map(Property::getId).toList();
        Map<Long, Double> avgSafetyRatingByPropertyId = availablePropertyIds.isEmpty()
                ? Map.of()
                : safetyReviewRepository.aggregateByPropertyIds(availablePropertyIds).stream()
                        .collect(Collectors.toMap(
                                SafetyReviewRepository.PropertySafetyAggregate::getPropertyId,
                                SafetyReviewRepository.PropertySafetyAggregate::getAvgRating));

        List<MatchPairResult> allPairs = allTenants.stream()
                .flatMap(tenant -> availableProperties.stream().map(property -> {
                    Double avgSafetyRating = avgSafetyRatingByPropertyId.get(property.getId());
                    Map<String, Integer> breakdown = MatchScoringEngine.scoreBreakdown(property, tenant, avgSafetyRating);
                    int total = MatchScoringEngine.totalScore(breakdown);
                    return new MatchPairResult(tenant.getUser().getId(), property, total, breakdown);
                }))
                .toList();

        return new Aggregate(allProperties, allTenants, availableProperties, allPairs);
    }
}
