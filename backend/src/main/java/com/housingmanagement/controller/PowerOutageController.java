package com.housingmanagement.controller;

import com.housingmanagement.dto.request.ReportOutageRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.PowerOutageResponse;
import com.housingmanagement.service.PowerOutageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/properties/{propertyId}/outages")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN') or hasRole('RENTER')")
public class PowerOutageController {

    private final PowerOutageService powerOutageService;

    @PostMapping
    public ResponseEntity<ApiResponse<PowerOutageResponse>> reportOutage(
            @PathVariable Long propertyId, @Valid @RequestBody ReportOutageRequest request) {
        PowerOutageResponse outage = powerOutageService.reportOutage(propertyId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Outage reported", outage));
    }

    @PatchMapping("/{outageId}/resolve")
    public ResponseEntity<ApiResponse<PowerOutageResponse>> resolveOutage(
            @PathVariable Long propertyId, @PathVariable Long outageId) {
        return ResponseEntity.ok(ApiResponse.success(
                "Outage resolved", powerOutageService.resolveOutage(propertyId, outageId)));
    }

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<PowerOutageResponse>> getActiveOutage(@PathVariable Long propertyId) {
        PowerOutageResponse active = powerOutageService.getActiveOutage(propertyId);
        return ResponseEntity.ok(ApiResponse.success(
                active == null ? "No active outage" : "Active outage retrieved", active));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<PowerOutageResponse>>> getOutageHistory(
            @PathVariable Long propertyId,
            @PageableDefault(size = 20, sort = "startedAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success(
                "Outage history retrieved", powerOutageService.getOutageHistory(propertyId, pageable)));
    }
}
