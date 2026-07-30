package com.housingmanagement.controller;

import com.housingmanagement.dto.request.TenantProfileRequest;
import com.housingmanagement.dto.request.UpdateTenantVerificationRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.TenantProfileAdminResponse;
import com.housingmanagement.dto.response.TenantProfileResponse;
import com.housingmanagement.service.TenantProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/tenants")
@RequiredArgsConstructor
public class TenantProfileController {

    private final TenantProfileService tenantProfileService;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<TenantProfileResponse>> getMyTenantProfile() {
        return ResponseEntity.ok(ApiResponse.success("Tenant profile retrieved", tenantProfileService.getMyTenantProfile()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<TenantProfileAdminResponse>>> getAllTenantProfiles(
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success("Tenants retrieved", tenantProfileService.getAllTenantProfiles(pageable)));
    }

    @PutMapping("/me")
    public ResponseEntity<ApiResponse<TenantProfileResponse>> saveMyTenantProfile(
            @Valid @RequestBody TenantProfileRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Tenant profile saved", tenantProfileService.saveMyTenantProfile(request)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TenantProfileAdminResponse>> updateTenantProfile(
            @PathVariable Long id, @Valid @RequestBody TenantProfileRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Tenant updated", tenantProfileService.updateTenantProfile(id, request)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}/verification")
    public ResponseEntity<ApiResponse<TenantProfileAdminResponse>> updateTenantVerification(
            @PathVariable Long id, @Valid @RequestBody UpdateTenantVerificationRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Tenant verification updated", tenantProfileService.updateTenantVerification(id, request)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteTenantProfile(@PathVariable Long id) {
        tenantProfileService.deleteTenantProfile(id);
        return ResponseEntity.ok(ApiResponse.success("Tenant deleted"));
    }
}
