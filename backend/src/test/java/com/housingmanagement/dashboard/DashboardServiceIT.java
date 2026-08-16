package com.housingmanagement.dashboard;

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
import com.housingmanagement.security.UserPrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class DashboardServiceIT {

    @Autowired
    private DashboardService dashboardService;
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

        propertyRepository.save(property("Available Small", new BigDecimal("100000"), 2, PropertyStatus.AVAILABLE));
        propertyRepository.save(property("Available Large", new BigDecimal("200000"), 4, PropertyStatus.AVAILABLE));
        propertyRepository.save(property("Rented Out", new BigDecimal("150000"), 3, PropertyStatus.RENTED));

        User tenantUser = userRepository.save(User.builder()
                .firstName("Tess").lastName("Tenant").email("dash.tenant@example.com").password("hashed")
                .role(Role.ROLE_TENANT).emailVerified(true).build());

        tenantProfileRepository.save(TenantProfile.builder()
                .user(tenantUser)
                .budget(new BigDecimal("120000"))
                .preferredBedroomsMin(2).preferredBedroomsMax(4)
                .prefersPool(false)
                .build());

        UserPrincipal principal = UserPrincipal.create(tenantUser);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    private Property property(String title, BigDecimal price, int bedrooms, PropertyStatus status) {
        return Property.builder()
                .title(title)
                .address("1 Dashboard St").city("Dashville").state("DB").zipCode("33333")
                .price(price)
                .bedrooms(bedrooms).bathrooms(2).areaSqft(1200)
                .status(status)
                .floors(1).hasPool(false)
                .conditionStatus(ConditionStatus.GOOD).integrityScore(60)
                .underRenovation(false)
                .locationRating(LocationRating.GOOD)
                .distanceToHealthcare(3.0).distanceToEducation(3.0).distanceToMajorRoads(3.0)
                .fireDepartmentResponseTime(5.0)
                .communityEnvironment(CommunityEnvironment.SILENT)
                .socialEnvironment(SocialEnvironment.NEUTRAL)
                .build();
    }

    @Test
    void getSummary_computesKpisFromSeededData() {
        DashboardSummaryResponse summary = dashboardService.getSummary();

        assertThat(summary.kpis().totalProperties()).isEqualTo(3);
        assertThat(summary.kpis().totalTenants()).isEqualTo(1);
        assertThat(summary.kpis().propertiesAvailableNow()).isEqualTo(2);
        assertThat(summary.kpis().occupancyRatePercent()).isCloseTo(33.33, org.assertj.core.data.Offset.offset(0.1));
        assertThat(summary.kpis().averageMatchScore()).isGreaterThan(0);
    }

    @Test
    void getSummary_chartsAreConsistentWithProperties() {
        DashboardSummaryResponse summary = dashboardService.getSummary();

        long integrityTotal = summary.charts().integrityScoreDistribution().stream()
                .mapToLong(IntegrityBucketResponse::propertyCount).sum();
        assertThat(integrityTotal).isEqualTo(3);

        long locationTotal = summary.charts().locationRatingBreakdown().stream()
                .mapToLong(LocationRatingBreakdownResponse::propertyCount).sum();
        assertThat(locationTotal).isEqualTo(3);
    }

    @Test
    void getSummary_recentActivityIncludesLatestMatchForCurrentUser() {
        DashboardSummaryResponse summary = dashboardService.getSummary();

        assertThat(summary.recentActivity().recentlyAdded()).hasSize(3);
        assertThat(summary.recentActivity().yourLatestMatch()).isNotNull();
    }

    @Test
    void getSummary_insightsAreNonEmptyWhenDataExists() {
        DashboardSummaryResponse summary = dashboardService.getSummary();

        assertThat(summary.insights()).isNotEmpty();
    }
}
