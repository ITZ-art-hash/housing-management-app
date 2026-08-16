package com.housingmanagement.service;

import com.housingmanagement.dto.request.LoginRequest;
import com.housingmanagement.dto.request.RefreshTokenRequest;
import com.housingmanagement.dto.request.RegisterRequest;
import com.housingmanagement.dto.response.AuthResponse;
import com.housingmanagement.dto.response.UserResponse;
import com.housingmanagement.entity.RefreshToken;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.IdProofType;
import com.housingmanagement.enums.RenterVerificationStatus;
import com.housingmanagement.enums.Role;
import com.housingmanagement.exception.AccountLockedException;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.exception.InvalidCredentialsException;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.JwtTokenProvider;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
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

        Role role = resolveRole(request.role());

        User.UserBuilder builder = User.builder()
                .firstName(request.firstName())
                .lastName(request.lastName())
                .email(email)
                .phone(request.phone())
                .password(passwordEncoder.encode(request.password()))
                .role(role);

        if (role == Role.ROLE_RENTER) {
            IdProofType idProofType = resolveIdProofType(request.idProofType());
            if (idProofType == null || request.idProofUrl() == null || request.idProofUrl().isBlank()
                    || !Boolean.TRUE.equals(request.agreedToTerms())) {
                throw new BadRequestException(
                        "Renters must provide idProofType, idProofUrl, and agree to the terms");
            }
            builder.idProofType(idProofType)
                    .idProofUrl(request.idProofUrl())
                    .renterVerificationStatus(RenterVerificationStatus.PENDING)
                    .agreedToTermsAt(Instant.now());
        }

        User user = builder.build();

        user = userRepository.save(user);
        log.info("User registered successfully: id={}, email={}", user.getId(), user.getEmail());

        emailVerificationService.createVerificationToken(user);

        return UserResponse.from(user);
    }

    private Role resolveRole(String requestedRole) {
        if (requestedRole == null) {
            throw new BadRequestException("Role is required");
        }
        return switch (requestedRole) {
            case "RENTER" -> Role.ROLE_RENTER;
            case "TENANT" -> Role.ROLE_TENANT;
            default -> throw new BadRequestException("Role must be either RENTER or TENANT");
        };
    }

    private IdProofType resolveIdProofType(String requestedIdProofType) {
        if (requestedIdProofType == null) {
            return null;
        }
        try {
            return IdProofType.valueOf(requestedIdProofType);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid ID proof type");
        }
    }

    // Each failed login attempt adds this much to failedLoginScore; a lockout trips once the
    // score reaches LOCKOUT_THRESHOLD, i.e. after 4 consecutive failures (0.5 * 4 = 2.0).
    private static final BigDecimal FAILED_LOGIN_INCREMENT = new BigDecimal("0.5");
    private static final BigDecimal LOCKOUT_THRESHOLD = new BigDecimal("2.0");
    private static final long LOCKOUT_MINUTES = 15;

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = request.email().toLowerCase(Locale.ROOT);
        log.debug("Authenticating user: {}", email);

        User existingUser = userRepository.findByEmail(email).orElse(null);

        if (existingUser != null && existingUser.getLockedUntil() != null
                && existingUser.getLockedUntil().isAfter(Instant.now())) {
            log.warn("Login blocked - account temporarily locked: {}", email);
            throw new AccountLockedException(lockedMessage(existingUser.getLockedUntil()));
        }

        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.password()));
        } catch (BadCredentialsException ex) {
            log.warn("Authentication failed for email: {}", email);
            recordFailedLogin(existingUser);
            throw ex;
        }

        SecurityContextHolder.getContext().setAuthentication(authentication);

        String accessToken = jwtTokenProvider.generateAccessToken(authentication);

        UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findByEmail(userPrincipal.getEmail())
                .orElseThrow();

        user.setFailedLoginScore(BigDecimal.ZERO);
        user.setLockedUntil(null);
        userRepository.save(user);

        refreshTokenService.revokeAllUserTokens(user.getId());
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user);

        log.info("User authenticated successfully: id={}, email={}", user.getId(), user.getEmail());

        return AuthResponse.of(accessToken, refreshToken.getToken());
    }

    /**
     * Records a failed login attempt and always throws — either an {@link InvalidCredentialsException}
     * stating how many attempts remain before lockout, or (once the threshold is crossed) an
     * {@link AccountLockedException}. Only a real {@code User} row has its score persisted; for an
     * unknown email there's nothing to persist, so the same "first failure" message is shown without
     * revealing that the account doesn't exist.
     */
    private void recordFailedLogin(User user) {
        if (user == null) {
            throw new InvalidCredentialsException(remainingAttemptsMessage(FAILED_LOGIN_INCREMENT));
        }

        BigDecimal newScore = user.getFailedLoginScore().add(FAILED_LOGIN_INCREMENT);
        if (newScore.compareTo(LOCKOUT_THRESHOLD) >= 0) {
            user.setFailedLoginScore(BigDecimal.ZERO);
            user.setLockedUntil(Instant.now().plus(LOCKOUT_MINUTES, ChronoUnit.MINUTES));
            userRepository.save(user);
            log.warn("Account locked after repeated failed logins: {}", user.getEmail());
            throw new AccountLockedException(lockedMessage(user.getLockedUntil()));
        }

        user.setFailedLoginScore(newScore);
        userRepository.save(user);
        throw new InvalidCredentialsException(remainingAttemptsMessage(newScore));
    }

    private String remainingAttemptsMessage(BigDecimal score) {
        int remainingAttempts = LOCKOUT_THRESHOLD.subtract(score)
                .divide(FAILED_LOGIN_INCREMENT)
                .intValue();
        return String.format("Invalid email or password. %d attempt%s remaining before temporary lockout.",
                remainingAttempts, remainingAttempts == 1 ? "" : "s");
    }

    private String lockedMessage(Instant lockedUntil) {
        return "Your account is temporarily locked due to too many failed login attempts. "
                + "Please try again in " + formatRemaining(lockedUntil) + ".";
    }

    private String formatRemaining(Instant lockedUntil) {
        long totalSeconds = Math.max(0, Duration.between(Instant.now(), lockedUntil).getSeconds());
        long minutes = totalSeconds / 60;
        long seconds = totalSeconds % 60;
        if (minutes > 0 && seconds > 0) {
            return String.format("%d minute%s and %d second%s",
                    minutes, minutes == 1 ? "" : "s", seconds, seconds == 1 ? "" : "s");
        } else if (minutes > 0) {
            return String.format("%d minute%s", minutes, minutes == 1 ? "" : "s");
        } else {
            return String.format("%d second%s", seconds, seconds == 1 ? "" : "s");
        }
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
