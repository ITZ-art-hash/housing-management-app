package com.housingmanagement.service;

import com.housingmanagement.dto.request.LoginRequest;
import com.housingmanagement.dto.request.RefreshTokenRequest;
import com.housingmanagement.dto.request.RegisterRequest;
import com.housingmanagement.dto.response.AuthResponse;
import com.housingmanagement.dto.response.UserResponse;
import com.housingmanagement.entity.RefreshToken;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.Role;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.JwtTokenProvider;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final RefreshTokenService refreshTokenService;
    private final EmailVerificationService emailVerificationService;

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String email = request.email().toLowerCase(Locale.ROOT);
        log.debug("Processing registration for email: {}", email);

        if (userRepository.existsByEmail(email)) {
            log.warn("Registration failed - email already exists: {}", email);
            throw new BadRequestException("Email is already registered");
        }

        User user = User.builder()
                .firstName(request.firstName())
                .lastName(request.lastName())
                .email(email)
                .phone(request.phone())
                .password(passwordEncoder.encode(request.password()))
                .role(Role.ROLE_USER)
                .build();

        user = userRepository.save(user);
        log.info("User registered successfully: id={}, email={}", user.getId(), user.getEmail());

        emailVerificationService.createVerificationToken(user);

        return UserResponse.from(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = request.email().toLowerCase(Locale.ROOT);
        log.debug("Authenticating user: {}", email);

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.password()));

        SecurityContextHolder.getContext().setAuthentication(authentication);

        String accessToken = jwtTokenProvider.generateAccessToken(authentication);

        UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findByEmail(userPrincipal.getEmail())
                .orElseThrow();

        refreshTokenService.revokeAllUserTokens(user.getId());
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user);

        log.info("User authenticated successfully: id={}, email={}", user.getId(), user.getEmail());

        return AuthResponse.of(accessToken, refreshToken.getToken());
    }

    @Transactional
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        log.debug("Processing token refresh request");

        RefreshToken refreshToken = refreshTokenService.verifyRefreshToken(request.refreshToken());
        User user = refreshToken.getUser();

        String roles = user.getRole().name();
        String accessToken = jwtTokenProvider.generateAccessTokenFromEmail(
                user.getEmail(), user.getId(), roles);

        refreshToken.setDeleted(true);
        RefreshToken newRefreshToken = refreshTokenService.createRefreshToken(user);

        log.debug("Token refreshed for user id: {}", user.getId());

        return AuthResponse.of(accessToken, newRefreshToken.getToken());
    }

    @Transactional
    public void logout() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal userPrincipal) {
            refreshTokenService.revokeAllUserTokens(userPrincipal.getId());
            log.info("User logged out: id={}, email={}", userPrincipal.getId(), userPrincipal.getEmail());
        }
        SecurityContextHolder.clearContext();
    }
}
