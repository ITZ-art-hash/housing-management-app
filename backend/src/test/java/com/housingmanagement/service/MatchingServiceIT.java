package com.housingmanagement.service;

import com.housingmanagement.TestcontainersConfiguration;
import com.housingmanagement.dto.response.MatchResultResponse;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.Role;
import com.housingmanagement.enums.SocialEnvironment;
import com.housingmanagement.exception.BadRequestException;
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
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class MatchingServiceIT {

    @Autowired
    private MatchingService matchingService;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private TenantProfileRepository tenantProfileRepository;
    @Autowired
    private PropertyRepository propertyRepository;

    private TenantProfile tenantProfile;

    @BeforeEach
    void seed() {
        propertyRepository.deleteAll();
        tenantProfileRepository.deleteAll();
        userRepository.deleteAll();

        User tenantUser = userRepository.save(User.builder()
                .firstName("Tess")
                .lastName("Tenant")
                .email("tess.tenant@example.com")
                .password("hashed")
                .role(Role.ROLE_TENANT)
                .emailVerified(true)
                .build());

        tenantProfile = tenantProfileRepository.save(TenantProfile.builder()
                .user(tenantUser)
                .budget(new BigDecimal("150000"))
                .preferredBedroomsMin(2)
                .preferredBedroomsMax(4)
                .prefersPool(true)
                .preferredLocationRating(LocationRating.EXCELLENT)
                .preferredCommunityEnvironment(CommunityEnvironment.SILENT)
                .preferredSocialEnvironment(SocialEnvironment.FRIENDLY)
                .maxDistanceHealthcare(5.0)
                .maxDistanceEducation(5.0)
                .maxDistanceRoads(5.0)
                .build());

        propertyRepository.save(bestFitProperty());
        propertyRepository.save(poorFitProperty());
        propertyRepository.save(unavailableProperty());

        setSecurityContext(tenantUser);
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    private Property bestFitProperty() {
        return Property.builder()
                .title("Best Fit")
                .address("1 Match St").city("Matchville").state("MV").zipCode("00001")
                .price(new BigDecimal("140000"))
                .bedrooms(3).bathrooms(2).areaSqft(1500)
                .status(PropertyStatus.AVAILABLE)
                .floors(1).hasPool(true)
                .conditionStatus(ConditionStatus.EXCELLENT).integrityScore(95)
                .underRenovation(false)
                .locationRating(LocationRating.EXCELLENT)
                .distanceToHealthcare(2.0).distanceToEducation(2.0).distanceToMajorRoads(2.0)
                .fireDepartmentResponseTime(3.0)
                .communityEnvironment(CommunityEnvironment.SILENT)
                .socialEnvironment(SocialEnvironment.FRIENDLY)
                .build();
    }

    private Property poorFitProperty() {
        return Property.builder()
                .title("Poor Fit")
                .address("2 Mismatch Ave").city("Matchville").state("MV").zipCode("00002")
                .price(new BigDecimal("400000"))
                .bedrooms(1).bathrooms(1).areaSqft(600)
                .status(PropertyStatus.AVAILABLE)
                .floors(1).hasPool(false)
                .conditionStatus(ConditionStatus.BAD).integrityScore(10)
                .underRenovation(false)
                .locationRating(LocationRating.BAD)
                .distanceToHealthcare(30.0).distanceToEducation(30.0).distanceToMajorRoads(30.0)
                .fireDepartmentResponseTime(20.0)
                .communityEnvironment(CommunityEnvironment.NOISY)
                .socialEnvironment(SocialEnvironment.UNFRIENDLY)
                .build();
    }

    private Property unavailableProperty() {
        Property property = bestFitProperty();
        property.setTitle("Rented Away");
        property.setStatus(PropertyStatus.RENTED);
        return property;
    }

    private void setSecurityContext(User user) {
        UserPrincipal principal = UserPrincipal.create(user);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
    }

    @Test
    void getMatches_ranksDescendingByScoreAndExcludesUnavailable() {
        List<MatchResultResponse> matches = matchingService.getMatches(tenantProfile.getId());

        assertThat(matches).hasSize(2);
        assertThat(matches).extracting(MatchResultResponse::property)
                .extracting(p -> p.title())
                .doesNotContain("Rented Away");
        assertThat(matches.get(0).matchScore()).isGreaterThanOrEqualTo(matches.get(1).matchScore());
        assertThat(matches.get(0).property().title()).isEqualTo("Best Fit");
    }

    @Test
    void getMatches_breakdownSumsToTotal() {
        List<MatchResultResponse> matches = matchingService.getMatches(tenantProfile.getId());

        for (MatchResultResponse match : matches) {
            int sum = match.scoreBreakdown().values().stream().mapToInt(Integer::intValue).sum();
            assertThat(sum).isEqualTo(match.matchScore());
        }
    }

    @Test
    void getMatches_rejectsNonOwningNonAdminUser() {
        User otherUser = userRepository.save(User.builder()
                .firstName("Other")
                .lastName("User")
                .email("other.user@example.com")
                .password("hashed")
                .role(Role.ROLE_TENANT)
                .emailVerified(true)
                .build());
        setSecurityContext(otherUser);

        assertThatThrownBy(() -> matchingService.getMatches(tenantProfile.getId()))
                .isInstanceOf(BadRequestException.class);
    }
}
