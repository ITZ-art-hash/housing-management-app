package com.housingmanagement.dto.response;

import com.housingmanagement.entity.User;

import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        String firstName,
        String lastName,
        String email,
        String phone,
        String address,
        String gender,
        String role,
        boolean emailVerified,
        boolean active,
        LocalDateTime createdDate
) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress(),
                user.getGender().name(),
                user.getRole().name(),
                user.isEmailVerified(),
                user.isActive(),
                user.getCreatedDate());
    }
}
