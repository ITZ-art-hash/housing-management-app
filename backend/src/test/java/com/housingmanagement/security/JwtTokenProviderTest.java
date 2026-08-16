package com.housingmanagement.security;

import com.housingmanagement.entity.User;
import com.housingmanagement.enums.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;

class JwtTokenProviderTest {

    private JwtTokenProvider jwtTokenProvider;

    private JwtTokenProvider newProvider(String rawSecret, long expirationMs) {
        JwtTokenProvider provider = new JwtTokenProvider();
        String encodedSecret = Base64.getEncoder().encodeToString(rawSecret.getBytes());
        ReflectionTestUtils.setField(provider, "jwtSecret", encodedSecret);
        ReflectionTestUtils.setField(provider, "accessTokenExpirationMs", expirationMs);
        provider.init();
        return provider;
    }

    @BeforeEach
    void setUp() {
        jwtTokenProvider = newProvider("unit-test-secret-key-must-be-256-bits-long!!", 900_000L);
    }

    @Test
    void generateAccessTokenFromEmail_roundTripsEmailAndValidates() {
        String token = jwtTokenProvider.generateAccessTokenFromEmail("user@example.com", 42L, "ROLE_TENANT");

        assertThat(jwtTokenProvider.validateToken(token)).isTrue();
        assertThat(jwtTokenProvider.getEmailFromToken(token)).isEqualTo("user@example.com");
    }

    @Test
    void generateAccessToken_fromAuthentication_producesValidTokenForPrincipalEmail() {
        User user = User.builder()
                .firstName("Jane")
                .lastName("Doe")
                .email("jane.doe@example.com")
                .password("hashed")
                .role(Role.ROLE_TENANT)
                .build();
        UserPrincipal principal = UserPrincipal.create(user);
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                principal, null, principal.getAuthorities());

        String token = jwtTokenProvider.generateAccessToken(authentication);

        assertThat(jwtTokenProvider.validateToken(token)).isTrue();
        assertThat(jwtTokenProvider.getEmailFromToken(token)).isEqualTo("jane.doe@example.com");
    }

    @Test
    void validateToken_rejectsTamperedToken() {
        String token = jwtTokenProvider.generateAccessTokenFromEmail("user@example.com", 1L, "ROLE_TENANT");
        char lastChar = token.charAt(token.length() - 1);
        String tampered = token.substring(0, token.length() - 1) + (lastChar == 'A' ? 'B' : 'A');

        assertThat(jwtTokenProvider.validateToken(tampered)).isFalse();
    }

    @Test
    void validateToken_rejectsTokenSignedWithDifferentSecret() {
        JwtTokenProvider otherProvider = newProvider("a-completely-different-secret-key-256-bits!!", 900_000L);
        String token = otherProvider.generateAccessTokenFromEmail("user@example.com", 1L, "ROLE_TENANT");

        assertThat(jwtTokenProvider.validateToken(token)).isFalse();
    }

    @Test
    void validateToken_rejectsExpiredToken() {
        JwtTokenProvider expiredProvider = newProvider("unit-test-secret-key-must-be-256-bits-long!!", -1_000L);
        String token = expiredProvider.generateAccessTokenFromEmail("user@example.com", 1L, "ROLE_TENANT");

        assertThat(expiredProvider.validateToken(token)).isFalse();
    }

    @Test
    void validateToken_rejectsMalformedToken() {
        assertThat(jwtTokenProvider.validateToken("not-a-jwt-at-all")).isFalse();
    }
}
