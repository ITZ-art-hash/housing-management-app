package com.housingmanagement.controller;

import com.housingmanagement.dto.request.SafetyReviewRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.SafetyReviewResponse;
import com.housingmanagement.service.SafetyReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/properties/{propertyId}/safety-reviews")
@RequiredArgsConstructor
public class SafetyReviewController {

    private final SafetyReviewService safetyReviewService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<SafetyReviewResponse>>> listReviews(@PathVariable Long propertyId) {
        return ResponseEntity.ok(ApiResponse.success("Safety reviews retrieved", safetyReviewService.listReviews(propertyId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SafetyReviewResponse>> addReview(
            @PathVariable Long propertyId, @Valid @RequestBody SafetyReviewRequest request) {
        SafetyReviewResponse review = safetyReviewService.addReview(propertyId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Safety review saved", review));
    }

    @DeleteMapping("/{reviewId}")
    public ResponseEntity<ApiResponse<Void>> deleteReview(
            @PathVariable Long propertyId, @PathVariable Long reviewId) {
        safetyReviewService.deleteReview(propertyId, reviewId);
        return ResponseEntity.ok(ApiResponse.success("Safety review deleted"));
    }
}
