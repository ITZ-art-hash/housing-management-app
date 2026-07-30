package com.housingmanagement.service;

import com.housingmanagement.dto.request.ChangePasswordRequest;
import com.housingmanagement.dto.request.ProfileUpdateRequest;
import com.housingmanagement.dto.response.UserResponse;
import com.housingmanagement.entity.User;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProfileService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;

    @Transactional(readOnly = true)
    public UserResponse getMyProfile() {
        return UserResponse.from(currentUser());
    }

    @Transactional
    public UserResponse updateMyProfile(ProfileUpdateRequest request) {
        User user = currentUser();
        String newEmail = request.email().toLowerCase(Locale.ROOT);
        if (!newEmail.equals(user.getEmail()) && userRepository.existsByEmail(newEmail)) {
            throw new BadRequestException("Email is already registered");
        }

        user.setFirstName(request.firstName());
        user.setLastName(request.lastName());
        user.setEmail(newEmail);
        user.setPhone(request.phone());
        user.setAddress(request.address());
        user.setGender(request.gender());

        log.info("Updated profile for user id={}", user.getId());
        return UserResponse.from(user);
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        User user = currentUser();
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        refreshTokenService.revokeAllUserTokens(user.getId());
        log.info("Password changed for user id={}", user.getId());
    }

    private User currentUser() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return userRepository.findByEmail(principal.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", principal.getEmail()));
    }
}
