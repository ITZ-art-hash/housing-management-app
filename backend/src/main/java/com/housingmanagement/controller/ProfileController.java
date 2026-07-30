package com.housingmanagement.controller;

import com.housingmanagement.dto.request.ChangePasswordRequest;
import com.housingmanagement.dto.request.ProfileUpdateRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.UserResponse;
import com.housingmanagement.service.ProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getMyProfile() {
        return ResponseEntity.ok(ApiResponse.success("Profile retrieved", profileService.getMyProfile()));
    }

    @PutMapping("/update")
    public ResponseEntity<ApiResponse<UserResponse>> updateMyProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Profile updated", profileService.updateMyProfile(request)));
    }

    @PutMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        profileService.changePassword(request);
        return ResponseEntity.ok(ApiResponse.success("Password changed successfully"));
    }
}
