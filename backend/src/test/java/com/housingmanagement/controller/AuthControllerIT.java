package com.housingmanagement.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.housingmanagement.TestcontainersConfiguration;
import com.housingmanagement.dto.request.ForgotPasswordRequest;
import com.housingmanagement.dto.request.LoginRequest;
import com.housingmanagement.dto.request.RefreshTokenRequest;
import com.housingmanagement.dto.request.RegisterRequest;
import com.housingmanagement.dto.request.ResetPasswordRequest;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.Role;
import com.housingmanagement.repository.EmailVerificationTokenRepository;
import com.housingmanagement.repository.PasswordResetTokenRepository;
import com.housingmanagement.repository.RefreshTokenRepository;
import com.housingmanagement.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class AuthControllerIT {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private EmailVerificationTokenRepository emailVerificationTokenRepository;
    @Autowired
    private RefreshTokenRepository refreshTokenRepository;
    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;

    private static final String SEEDED_EMAIL = "auth.flow.user@example.com";
    private static final String SEEDED_PASSWORD = "Sup3rSecret!";

    @BeforeEach
    void seed() {
        userRepository.findByEmail(SEEDED_EMAIL).ifPresentOrElse(
                existing -> { },
                () -> userRepository.save(User.builder()
                        .firstName("Auth")
                        .lastName("Flow")
                        .email(SEEDED_EMAIL)
                        .password(passwordEncoder.encode(SEEDED_PASSWORD))
                        .role(Role.ROLE_TENANT)
                        .emailVerified(true)
                        .build()));
    }

    private JsonNode dataOf(MvcResult result) throws Exception {
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.get("data");
    }

    private JsonNode login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andReturn();
        return dataOf(result);
    }

    @Test
    void register_createsUserAndIssuesVerificationToken() throws Exception {
        String email = "brand.new.user@example.com";
        RegisterRequest request = new RegisterRequest(
                "Brand", "New", email, "9876543210", "Str0ng!Pass", "TENANT", null, null, null);

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value(email));

        User saved = userRepository.findByEmail(email).orElseThrow();
        assertThat(saved.isEmailVerified()).isFalse();
        assertThat(emailVerificationTokenRepository.findByUserIdAndUsedFalse(saved.getId())).isPresent();
    }

    @Test
    void register_rejectsDuplicateEmail() throws Exception {
        RegisterRequest request = new RegisterRequest(
                "Dup", "User", SEEDED_EMAIL, "9876543210", "Str0ng!Pass", "TENANT", null, null, null);

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void login_returnsAccessAndRefreshTokens() throws Exception {
        JsonNode data = login(SEEDED_EMAIL, SEEDED_PASSWORD);

        assertThat(data.get("accessToken").asText()).isNotBlank();
        assertThat(data.get("refreshToken").asText()).isNotBlank();
    }

    @Test
    void login_rejectsWrongPassword() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(SEEDED_EMAIL, "wrong-password"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshToken_rotatesTokenAndInvalidatesThePrevious() throws Exception {
        JsonNode loginData = login(SEEDED_EMAIL, SEEDED_PASSWORD);
        String originalRefreshToken = loginData.get("refreshToken").asText();

        MvcResult refreshResult = mockMvc.perform(post("/api/v1/auth/refresh-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RefreshTokenRequest(originalRefreshToken))))
                .andExpect(status().isOk())
                .andReturn();
        String rotatedRefreshToken = dataOf(refreshResult).get("refreshToken").asText();

        assertThat(rotatedRefreshToken).isNotEqualTo(originalRefreshToken);

        // The original refresh token must no longer be usable after rotation.
        mockMvc.perform(post("/api/v1/auth/refresh-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RefreshTokenRequest(originalRefreshToken))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logout_revokesRefreshTokensForTheUser() throws Exception {
        JsonNode loginData = login(SEEDED_EMAIL, SEEDED_PASSWORD);
        String accessToken = loginData.get("accessToken").asText();
        String refreshToken = loginData.get("refreshToken").asText();

        mockMvc.perform(post("/api/v1/auth/logout")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/refresh-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RefreshTokenRequest(refreshToken))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void forgotPassword_thenResetPassword_allowsLoginWithNewPassword() throws Exception {
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ForgotPasswordRequest(SEEDED_EMAIL))))
                .andExpect(status().isOk());

        User user = userRepository.findByEmail(SEEDED_EMAIL).orElseThrow();
        String token = passwordResetTokenRepository.findByUserIdAndUsedFalse(user.getId())
                .orElseThrow().getToken();

        String newPassword = "N3wSecret!Pass";
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ResetPasswordRequest(token, newPassword))))
                .andExpect(status().isOk());

        // Old password not valid, new password logs in.
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(SEEDED_EMAIL, SEEDED_PASSWORD))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(SEEDED_EMAIL, newPassword))))
                .andExpect(status().isOk());

        // Reset the seeded user's password back so other tests in this class stay independent.
        user.setPassword(passwordEncoder.encode(SEEDED_PASSWORD));
        userRepository.save(user);
    }

    @Test
    void forgotPassword_doesNotRevealWhetherEmailIsRegistered() throws Exception {
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ForgotPasswordRequest("no.such.user@example.com"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void resetPassword_rejectsInvalidToken() throws Exception {
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ResetPasswordRequest("not-a-real-token", "N3wSecret!Pass"))))
                .andExpect(status().isBadRequest());
    }
}
