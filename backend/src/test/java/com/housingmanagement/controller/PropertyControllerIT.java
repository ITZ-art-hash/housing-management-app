package com.housingmanagement.controller;

import com.housingmanagement.TestcontainersConfiguration;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.Role;
import com.housingmanagement.enums.SocialEnvironment;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.TestExecutionEvent;
import org.springframework.security.test.context.support.WithUserDetails;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class PropertyControllerIT {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private PropertyRepository propertyRepository;
    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void seed() {
        propertyRepository.deleteAll();

        userRepository.findByEmail("search.user@example.com").orElseGet(() -> userRepository.save(User.builder()
                .firstName("Search")
                .lastName("User")
                .email("search.user@example.com")
                .password("hashed")
                .role(Role.ROLE_TENANT)
                .emailVerified(true)
                .build()));

        propertyRepository.save(Property.builder()
                .title("Two Bed Pool")
                .address("1 Search St").city("Searchtown").state("ST").zipCode("11111")
                .price(new BigDecimal("120000"))
                .bedrooms(2).bathrooms(1).areaSqft(900)
                .status(PropertyStatus.AVAILABLE)
                .floors(1).hasPool(true)
                .conditionStatus(ConditionStatus.GOOD).integrityScore(70)
                .underRenovation(false)
                .locationRating(LocationRating.GOOD)
                .distanceToHealthcare(3.0).distanceToEducation(3.0).distanceToMajorRoads(3.0)
                .fireDepartmentResponseTime(5.0)
                .communityEnvironment(CommunityEnvironment.SILENT)
                .socialEnvironment(SocialEnvironment.NEUTRAL)
                .build());

        propertyRepository.save(Property.builder()
                .title("One Bed No Pool")
                .address("2 Search St").city("Searchtown").state("ST").zipCode("11112")
                .price(new BigDecimal("80000"))
                .bedrooms(1).bathrooms(1).areaSqft(600)
                .status(PropertyStatus.AVAILABLE)
                .floors(1).hasPool(false)
                .conditionStatus(ConditionStatus.GOOD).integrityScore(70)
                .underRenovation(false)
                .locationRating(LocationRating.GOOD)
                .distanceToHealthcare(3.0).distanceToEducation(3.0).distanceToMajorRoads(3.0)
                .fireDepartmentResponseTime(5.0)
                .communityEnvironment(CommunityEnvironment.SILENT)
                .socialEnvironment(SocialEnvironment.NEUTRAL)
                .build());
    }

    @Test
    @WithUserDetails(value = "search.user@example.com",
            userDetailsServiceBeanName = "userDetailsServiceImpl",
            setupBefore = TestExecutionEvent.TEST_EXECUTION)
    void searchProperties_filtersByBedroomsAndPool() throws Exception {
        mockMvc.perform(get("/api/v1/properties/search")
                        .param("minBedrooms", "2")
                        .param("hasPool", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content.length()").value(1))
                .andExpect(jsonPath("$.data.content[0].title").value("Two Bed Pool"))
                .andExpect(jsonPath("$.data.content[*].bedrooms", everyItem(greaterThanOrEqualTo(2))));
    }
}
