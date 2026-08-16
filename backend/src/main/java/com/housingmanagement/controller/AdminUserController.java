package com.housingmanagement.controller;

import com.housingmanagement.dto.request.UpdateRenterVerificationRequest;
import com.housingmanagement.dto.request.UpdateUserStatusRequest;
import com.housingmanagement.dto.request.UpdateUserVerificationRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.UserResponse;
import com.housingmanagement.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<UserResponse>>> getAllUsers(
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(
                ApiResponse.success("Users retrieved", userService.getAllUsers(pageable)));
    }

    @PatchMapping("/{userId}/status")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserStatus(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateUserStatusRequest request) {
        log.info("Admin status change request for user id: {} -> active={}", userId, request.active());
        UserResponse user = userService.updateUserStatus(userId, request.active());
        return ResponseEntity.ok(ApiResponse.success("User status updated", user));
    }

    @PatchMapping("/{userId}/verification")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserVerification(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateUserVerificationRequest request) {
        log.info("Admin verification change request for user id: {} -> verified={}", userId, request.verified());
        UserResponse user = userService.setUserVerified(userId, request.verified());
        String message = request.verified() ? "User verified" : "User unverified";
        return ResponseEntity.ok(ApiResponse.success(message, user));
    }

    @PatchMapping("/{userId}/renter-verification")
    public ResponseEntity<ApiResponse<UserResponse>> updateRenterVerification(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateRenterVerificationRequest request) {
        log.info("Admin renter verification change request for user id: {} -> status={}", userId, request.status());
        UserResponse user = userService.updateRenterVerificationStatus(userId, request.status());
        return ResponseEntity.ok(ApiResponse.success("Renter verification status updated", user));
    }

    @DeleteMapping("/{userId}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(@PathVariable Long userId) {
        log.info("Admin delete request for user id: {}", userId);
        userService.deleteUser(userId);
        return ResponseEntity.ok(ApiResponse.success("User deleted"));
    }
}
