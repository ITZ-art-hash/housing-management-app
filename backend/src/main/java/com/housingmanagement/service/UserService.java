package com.housingmanagement.service;

import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.UserResponse;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.RenterVerificationStatus;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RefreshTokenService refreshTokenService;

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();

        log.debug("Fetching user profile for email: {}", principal.getEmail());

        User user = userRepository.findByEmail(principal.getEmail())
                .orElseThrow(() -> {
                    log.error("Authenticated user not found in database: {}", principal.getEmail());
                    return new ResourceNotFoundException("User", "email", principal.getEmail());
                });

        return UserResponse.from(user);
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserResponse> getAllUsers(Pageable pageable) {
        log.debug("Fetching users page {} (size {})", pageable.getPageNumber(), pageable.getPageSize());
        return PagedResponse.from(userRepository.findAll(pageable).map(UserResponse::from));
    }

    @Transactional
    public UserResponse updateUserStatus(Long userId, boolean active) {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        if (principal.getId().equals(userId)) {
            throw new BadRequestException("You cannot change your own account status");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        user.setActive(active);
        log.info("User id={} set active={} by {}", userId, active, principal.getEmail());
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse setUserVerified(Long userId, boolean verified) {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        user.setEmailVerified(verified);
        log.info("User id={} set emailVerified={} by {}", userId, verified, principal.getEmail());
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse updateRenterVerificationStatus(Long userId, String status) {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        RenterVerificationStatus newStatus = RenterVerificationStatus.valueOf(status);
        user.setRenterVerificationStatus(newStatus);
        log.info("Renter verification for user id={} set to {} by {}", userId, newStatus, principal.getEmail());
        return UserResponse.from(user);
    }

    @Transactional
    public void deleteUser(Long userId) {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        if (principal.getId().equals(userId)) {
            throw new BadRequestException("You cannot delete your own account");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        user.setDeleted(true);
        refreshTokenService.revokeAllUserTokens(userId);
        log.info("User id={} deleted by {}", userId, principal.getEmail());
    }
}
