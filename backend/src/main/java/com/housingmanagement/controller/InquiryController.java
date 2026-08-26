package com.housingmanagement.controller;

import com.housingmanagement.dto.request.CreateInquiryRequest;
import com.housingmanagement.dto.request.RespondInquiryRequest;
import com.housingmanagement.dto.request.UpdateInquiryStatusRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.InquiryResponse;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.enums.InquiryStatus;
import com.housingmanagement.service.InquiryService;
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
@RequestMapping("/api/v1/inquiries")
@RequiredArgsConstructor
public class InquiryController {

    private final InquiryService inquiryService;

    @PreAuthorize("hasRole('TENANT') or hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<ApiResponse<InquiryResponse>> createInquiry(@Valid @RequestBody CreateInquiryRequest request) {
        InquiryResponse inquiry = inquiryService.createInquiry(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Inquiry sent", inquiry));
    }

    @PreAuthorize("hasRole('TENANT') or hasRole('ADMIN')")
    @GetMapping("/sent")
    public ResponseEntity<ApiResponse<PagedResponse<InquiryResponse>>> getSentInquiries(
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success("Sent inquiries retrieved", inquiryService.getSentInquiries(pageable)));
    }

    @PreAuthorize("hasRole('RENTER') or hasRole('ADMIN')")
    @GetMapping("/received")
    public ResponseEntity<ApiResponse<PagedResponse<InquiryResponse>>> getReceivedInquiries(
            @RequestParam(required = false) Long propertyId,
            @RequestParam(required = false) InquiryStatus status,
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success(
                "Received inquiries retrieved", inquiryService.getReceivedInquiries(propertyId, status, pageable)));
    }

    @PreAuthorize("hasRole('RENTER') or hasRole('ADMIN')")
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<InquiryResponse>> updateStatus(
            @PathVariable Long id, @Valid @RequestBody UpdateInquiryStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Inquiry status updated", inquiryService.updateStatus(id, request.status())));
    }

    @PreAuthorize("hasRole('RENTER') or hasRole('ADMIN')")
    @PostMapping("/{id}/respond")
    public ResponseEntity<ApiResponse<InquiryResponse>> respond(
            @PathVariable Long id, @Valid @RequestBody RespondInquiryRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Inquiry response saved", inquiryService.respond(id, request)));
    }
}
