package com.housingmanagement.controller;

import com.housingmanagement.dto.request.SavePropertyRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.SavedPropertyResponse;
import com.housingmanagement.service.SavedPropertyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/saved-properties")
@PreAuthorize("hasRole('TENANT') or hasRole('ADMIN')")
@RequiredArgsConstructor
public class SavedPropertyController {

    private final SavedPropertyService savedPropertyService;

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<SavedPropertyResponse>>> getMySavedProperties(
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success("Saved properties retrieved", savedPropertyService.getMySavedProperties(pageable)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SavedPropertyResponse>> saveProperty(@Valid @RequestBody SavePropertyRequest request) {
        SavedPropertyResponse saved = savedPropertyService.saveProperty(request.propertyId());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Property saved", saved));
    }

    @DeleteMapping("/{propertyId}")
    public ResponseEntity<ApiResponse<Void>> unsaveProperty(@PathVariable Long propertyId) {
        savedPropertyService.unsaveProperty(propertyId);
        return ResponseEntity.ok(ApiResponse.success("Property removed from saved list"));
    }
}
