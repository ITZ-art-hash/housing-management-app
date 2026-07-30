package com.housingmanagement.repository;

import com.housingmanagement.TestcontainersConfiguration;
import com.housingmanagement.entity.Property;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PriceRange;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.SocialEnvironment;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class PropertySpecificationsIT {

    @Autowired
    private PropertyRepository propertyRepository;

    @BeforeEach
    void seed() {
        propertyRepository.deleteAll();

        propertyRepository.save(property("Cheap No Pool", new BigDecimal("40000"), 2, false,
                LocationRating.BAD, ConditionStatus.BAD, CommunityEnvironment.NOISY));
        propertyRepository.save(property("Mid Pool", new BigDecimal("150000"), 4, true,
                LocationRating.GOOD, ConditionStatus.GOOD, CommunityEnvironment.SILENT));
        propertyRepository.save(property("Expensive Pool", new BigDecimal("600000"), 5, true,
                LocationRating.EXCELLENT, ConditionStatus.EXCELLENT, CommunityEnvironment.FESTIVE));
    }

    private Property property(String title, BigDecimal price, int bedrooms, boolean hasPool,
                               LocationRating locationRating, ConditionStatus conditionStatus,
                               CommunityEnvironment communityEnvironment) {
        return Property.builder()
                .title(title)
                .address("1 Test St")
                .city("Testville")
                .state("TS")
                .zipCode("00000")
                .price(price)
                .bedrooms(bedrooms)
                .bathrooms(2)
                .areaSqft(1200)
                .status(PropertyStatus.AVAILABLE)
                .floors(1)
                .hasPool(hasPool)
                .conditionStatus(conditionStatus)
                .integrityScore(70)
                .underRenovation(false)
                .locationRating(locationRating)
                .distanceToHealthcare(3.0)
                .distanceToEducation(3.0)
                .distanceToMajorRoads(3.0)
                .fireDepartmentResponseTime(4.0)
                .communityEnvironment(communityEnvironment)
                .socialEnvironment(SocialEnvironment.NEUTRAL)
                .build();
    }

    @Test
    void priceRange_filtersToBucket() {
        List<Property> results = propertyRepository.findAll(
                PropertySpecifications.priceRange(PriceRange.RANGE_100_200K));
        assertThat(results).extracting(Property::getTitle).containsExactly("Mid Pool");
    }

    @Test
    void hasPool_filtersCorrectly() {
        List<Property> results = propertyRepository.findAll(PropertySpecifications.hasPool(true));
        assertThat(results).extracting(Property::getTitle)
                .containsExactlyInAnyOrder("Mid Pool", "Expensive Pool");
    }

    @Test
    void minBedrooms_filtersCorrectly() {
        List<Property> results = propertyRepository.findAll(PropertySpecifications.minBedrooms(4));
        assertThat(results).extracting(Property::getTitle)
                .containsExactlyInAnyOrder("Mid Pool", "Expensive Pool");
    }

    @Test
    void combinedSpecifications_narrowResults() {
        Specification<Property> spec = Specification.allOf(List.of(
                PropertySpecifications.hasPool(true),
                PropertySpecifications.locationRating(LocationRating.GOOD)));

        List<Property> results = propertyRepository.findAll(spec, Pageable.unpaged()).getContent();
        assertThat(results).extracting(Property::getTitle).containsExactly("Mid Pool");
    }

    @Test
    void nullFilters_returnAllProperties() {
        Specification<Property> spec = Specification.allOf(List.of(
                PropertySpecifications.priceRange(null),
                PropertySpecifications.hasPool(null),
                PropertySpecifications.locationRating(null)));

        List<Property> results = propertyRepository.findAll(spec);
        assertThat(results).hasSize(3);
    }
}
