package com.housingmanagement.service;

import com.housingmanagement.TestcontainersConfiguration;
import com.housingmanagement.dto.request.ChangePasswordRequest;
import com.housingmanagement.dto.request.ProfileUpdateRequest;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.Gender;
import com.housingmanagement.enums.Role;
import com.housingmanagement.exception.BadRequestException;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class ProfileServiceIT {

    @Autowired
    private ProfileService profileService;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;

    private User user;

    @BeforeEach
    void seed() {
        userRepository.deleteAll();

        user = userRepository.save(User.builder()
                .firstName("Prof").lastName("User").email("profile.user@example.com")
                .password(passwordEncoder.encode("Original@123"))
                .role(Role.ROLE_TENANT).emailVerified(true).build());

        userRepository.save(User.builder()
                .firstName("Other").lastName("User").email("other.profile@example.com")
                .password(passwordEncoder.encode("Other@123"))
                .role(Role.ROLE_TENANT).emailVerified(true).build());

        UserPrincipal principal = UserPrincipal.create(user);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void updateMyProfile_rejectsDuplicateEmail() {
        ProfileUpdateRequest request = new ProfileUpdateRequest("Prof", "User", "other.profile@example.com", "9876543210", "123 Main St", Gender.NOT_SPECIFIED);

        assertThatThrownBy(() -> profileService.updateMyProfile(request))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void updateMyProfile_updatesNameAndEmail() {
        ProfileUpdateRequest request = new ProfileUpdateRequest("Professional", "User", "profile.user@example.com", "9876543210", "123 Main St", Gender.NOT_SPECIFIED);

        var response = profileService.updateMyProfile(request);

        assertThat(response.firstName()).isEqualTo("Professional");
    }

    @Test
    void changePassword_rejectsWrongCurrentPassword() {
        ChangePasswordRequest request = new ChangePasswordRequest("WrongPassword@1", "NewPassword@123");

        assertThatThrownBy(() -> profileService.changePassword(request))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void changePassword_succeedsAndReEncodes() {
        ChangePasswordRequest request = new ChangePasswordRequest("Original@123", "NewPassword@123");

        profileService.changePassword(request);

        User updated = userRepository.findById(user.getId()).orElseThrow();
        assertThat(passwordEncoder.matches("NewPassword@123", updated.getPassword())).isTrue();
    }
}
