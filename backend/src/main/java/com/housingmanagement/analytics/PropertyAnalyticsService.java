package com.housingmanagement.analytics;

import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PriceRange;
import com.housingmanagement.enums.SocialEnvironment;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.TenantProfileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PropertyAnalyticsService {

    // test
    private final PropertyRepository propertyRepository;
    private final TenantProfileRepository tenantProfileRepository;

    @Transactional(readOnly = true)
    public List<AvgPriceByRangeResponse> getAvgPriceByRange() {
        List<Property> properties = propertyRepository.findAll();

        Map<PriceRange, List<Property>> byRange = properties.stream()
                .collect(Collectors.groupingBy(p -> PriceRange.fromPrice(p.getPrice()),
                        () -> new EnumMap<>(PriceRange.class), Collectors.toList()));

        return byRange.entrySet().stream()
                .map(entry -> new AvgPriceByRangeResponse(
                        entry.getKey().name(),
                        average(entry.getValue().stream().map(Property::getPrice).toList()),
                        entry.getValue().size()))
                .sorted(Comparator.comparing(AvgPriceByRangeResponse::priceRange))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OccupancyByBedroomsResponse> getOccupancyByBedrooms() {
        return propertyRepository.countByBedroomsAndStatus().stream()
                .map(row -> new OccupancyByBedroomsResponse(
                        (Integer) row[0],
                        row[1].toString(),
                        (Long) row[2]))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ConditionPriceCorrelationResponse> getConditionVsPriceCorrelation() {
        return propertyRepository.avgPriceByConditionStatus().stream()
                .map(row -> new ConditionPriceCorrelationResponse(
                        row[0].toString(),
                        BigDecimal.valueOf(((Number) row[1]).doubleValue()).setScale(2, RoundingMode.HALF_UP),
                        (Long) row[2]))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TopDemandedFeatureResponse> getTopDemandedFeatures() {
        List<TenantProfile> tenants = tenantProfileRepository.findAll();
        if (tenants.isEmpty()) {
            return List.of();
        }

        return List.of(
                mostCommon("preferredLocationRating", tenants, TenantProfile::getPreferredLocationRating, LocationRating.class),
                mostCommon("preferredCommunityEnvironment", tenants, TenantProfile::getPreferredCommunityEnvironment, CommunityEnvironment.class),
                mostCommon("preferredSocialEnvironment", tenants, TenantProfile::getPreferredSocialEnvironment, SocialEnvironment.class),
                new TopDemandedFeatureResponse("prefersPool", "true",
                        tenants.stream().filter(TenantProfile::isPrefersPool).count()),
                mostCommonBedroomRange(tenants));
    }

    private <E extends Enum<E>> TopDemandedFeatureResponse mostCommon(
            String feature, List<TenantProfile> tenants, java.util.function.Function<TenantProfile, E> extractor, Class<E> type) {
        Map<E, Long> counts = tenants.stream()
                .map(extractor)
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.groupingBy(v -> v, Collectors.counting()));

        return counts.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(entry -> new TopDemandedFeatureResponse(feature, entry.getKey().name(), entry.getValue()))
                .orElse(new TopDemandedFeatureResponse(feature, null, 0));
    }

    private TopDemandedFeatureResponse mostCommonBedroomRange(List<TenantProfile> tenants) {
        Map<String, Long> counts = tenants.stream()
                .collect(Collectors.groupingBy(
                        t -> t.getPreferredBedroomsMin() + "-" + t.getPreferredBedroomsMax(),
                        Collectors.counting()));

        return counts.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(entry -> new TopDemandedFeatureResponse("preferredBedroomRange", entry.getKey(), entry.getValue()))
                .orElse(new TopDemandedFeatureResponse("preferredBedroomRange", null, 0));
    }

    private BigDecimal average(List<BigDecimal> values) {
        if (values.isEmpty()) {
            return BigDecimal.ZERO;
        }
        BigDecimal sum = values.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        return sum.divide(BigDecimal.valueOf(values.size()), 2, RoundingMode.HALF_UP);
    }
}
