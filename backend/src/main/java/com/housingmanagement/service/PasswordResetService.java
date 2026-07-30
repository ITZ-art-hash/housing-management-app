package com.housingmanagement.service;

import com.housingmanagement.entity.PasswordResetToken;
import com.housingmanagement.entity.User;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.repository.PasswordResetTokenRepository;
import com.housingmanagement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetService {

    private final PasswordResetTokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;
    private final MailService mailService;

    @Value("${app.password-reset.token-expiration-hours:1}")
    private int tokenExpirationHours;

    /**
     * Always succeeds from the caller's point of view, whether or not the
     * email is registered, so this endpoint can't be used to enumerate accounts.
     */
    @Transactional
    public void requestPasswordReset(String email) {
        String normalizedEmail = email.toLowerCase(Locale.ROOT);
        userRepository.findByEmail(normalizedEmail).ifPresentOrElse(this::issueResetToken,
                () -> log.info("Password reset requested for unknown email: {}", normalizedEmail));
    }

    private void issueResetToken(User user) {
        tokenRepository.findByUserIdAndUsedFalse(user.getId())
                .ifPresent(existing -> existing.setDeleted(true));

        PasswordResetToken token = PasswordResetToken.builder()
                .token(UUID.randomUUID().toString())
                .user(user)
                .expiryDate(Instant.now().plusSeconds(tokenExpirationHours * 3600L))
                .build();
        token = tokenRepository.save(token);

        log.info("Password reset token created for user id: {}", user.getId());
        mailService.send(user.getEmail(), "Reset your password",
                "Use this link to reset your password: /reset-password?token=" + token.getToken()
                        + "\nThis link expires in " + tokenExpirationHours + " hour(s). "
                        + "If you didn't request this, you can ignore this email.");
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {
        PasswordResetToken resetToken = tokenRepository.findByToken(token)
                .orElseThrow(() -> new BadRequestException("Invalid password reset token"));

        if (resetToken.isUsed()) {
            throw new BadRequestException("Password reset token has already been used");
        }
        if (resetToken.isExpired()) {
            throw new BadRequestException("Password reset token has expired. Please request a new one");
        }

        User user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        resetToken.setUsed(true);
        tokenRepository.save(resetToken);

        refreshTokenService.revokeAllUserTokens(user.getId());
        log.info("Password reset completed for user id: {}", user.getId());
    }
}
