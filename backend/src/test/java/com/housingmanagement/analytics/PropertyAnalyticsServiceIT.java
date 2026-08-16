package com.housingmanagement.analytics;

import com.housingmanagement.TestcontainersConfiguration;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.Role;
import com.housingmanagement.enums.SocialEnvironment;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.TenantProfileRepository;
import com.housingmanagement.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class PropertyAnalyticsServiceIT {

    @Autowired
    private PropertyAnalyticsService propertyAnalyticsService;
    @Autowired
    private PropertyRepository propertyRepository;
    @Autowired
    private TenantProfileRepository tenantProfileRepository;
    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void seed() {
        tenantProfileRepository.deleteAll();
        propertyRepository.deleteAll();
        userRepository.deleteAll();

        propertyRepository.save(property("A", new BigDecimal("40000"), 2, PropertyStatus.AVAILABLE, ConditionStatus.BAD));
        propertyRepository.save(property("B", new BigDecimal("60000"), 2, PropertyStatus.RENTED, ConditionStatus.GOOD));
        propertyRepository.save(property("C", new BigDecimal("180000"), 3, PropertyStatus.AVAILABLE, ConditionStatus.EXCELLENT));
        propertyRepository.save(property("D", new BigDecimal("220000"), 3, PropertyStatus.SOLD, ConditionStatus.EXCELLENT));

        User u1 = userRepository.save(user("t1@example.com"));
        User u2 = userRepository.save(user("t2@example.com"));

        tenantProfileRepository.save(tenant(u1, LocationRating.EXCELLENT, true));
        tenantProfileRepository.save(tenant(u2, LocationRating.EXCELLENT, false));
    }

    private User user(String email) {
        return User.builder()
                .firstName("T").lastName("User").email(email).password("hashed")
                .role(Role.ROLE_TENANT).emailVerified(true).build();
    }

    private TenantProfile tenant(User user, LocationRating preferredLocationRating, boolean prefersPool) {
        return TenantProfile.builder()
                .user(user)
                .budget(new BigDecimal("100000"))
                .preferredBedroomsMin(2)
                .preferredBedroomsMax(3)
                .prefersPool(prefersPool)
                .preferredLocationRating(preferredLocationRating)
                .build();
    }

    private Property property(String title, BigDecimal price, int bedrooms, PropertyStatus status, ConditionStatus conditionStatus) {
        return Property.builder()
                .title(title)
                .address("1 Analytics St").city("Analyticsville").state("AN").zipCode("22222")
                .price(price)
                .bedrooms(bedrooms).bathrooms(2).areaSqft(1000)
                .status(status)
                .floors(1).hasPool(false)
                .conditionStatus(conditionStatus).integrityScore(50)
                .underRenovation(false)
                .locationRating(LocationRating.GOOD)
                .distanceToHealthcare(3.0).distanceToEducation(3.0).distanceToMajorRoads(3.0)
                .fireDepartmentResponseTime(5.0)
                .communityEnvironment(CommunityEnvironment.SILENT)
                .socialEnvironment(SocialEnvironment.NEUTRAL)
                .build();
    }

    @Test
    void avgPriceByRange_bucketsCorrectly() {
        List<AvgPriceByRangeResponse> results = propertyAnalyticsService.getAvgPriceByRange();

        assertThat(results).extracting(AvgPriceByRangeResponse::priceRange)
                .contains("RANGE_0_50K", "RANGE_50_100K", "RANGE_100_200K", "RANGE_200_500K");

        AvgPriceByRangeResponse under50k = results.stream()
                .filter(r -> r.priceRange().equals("RANGE_0_50K")).findFirst().orElseThrow();
        assertThat(under50k.propertyCount()).isEqualTo(1);
        assertThat(under50k.avgPrice()).isEqualByComparingTo("40000");
    }

    @Test
    void occupancyByBedrooms_groupsByBedroomsAndStatus() {
        List<OccupancyByBedroomsResponse> results = propertyAnalyticsService.getOccupancyByBedrooms();

        assertThat(results).anySatisfy(r -> {
            assertThat(r.bedrooms()).isEqualTo(2);
            assertThat(r.status()).isEqualTo("AVAILABLE");
            assertThat(r.propertyCount()).isEqualTo(1);
        });
    }

    @Test
    void conditionVsPriceCorrelation_averagesPerCondition() {
        List<ConditionPriceCorrelationResponse> results = propertyAnalyticsService.getConditionVsPriceCorrelation();

        ConditionPriceCorrelationResponse excellent = results.stream()
                .filter(r -> r.conditionStatus().equals("EXCELLENT")).findFirst().orElseThrow();
        assertThat(excellent.propertyCount()).isEqualTo(2);
        assertThat(excellent.avgPrice()).isEqualByComparingTo("200000.00");
    }

    @Test
    void topDemandedFeatures_reflectsTenantPreferenceFrequencies() {
        List<TopDemandedFeatureResponse> results = propertyAnalyticsService.getTopDemandedFeatures();

        assertThat(results).anySatisfy(r -> {
            assertThat(r.feature()).isEqualTo("preferredLocationRating");
            assertThat(r.value()).isEqualTo("EXCELLENT");
            assertThat(r.tenantCount()).isEqualTo(2);
        });

        assertThat(results).anySatisfy(r -> {
            assertThat(r.feature()).isEqualTo("prefersPool");
            assertThat(r.tenantCount()).isEqualTo(1);
        });
    }
}
