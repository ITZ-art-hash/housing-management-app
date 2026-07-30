package com.housingmanagement.controller;

import com.housingmanagement.dto.request.PropertyPhotoRequest;
import com.housingmanagement.dto.request.PropertyRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.PropertyPhotoResponse;
import com.housingmanagement.dto.response.PropertyResponse;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PriceRange;
import com.housingmanagement.service.PropertyService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@Validated
@RestController
@RequestMapping("/api/v1/properties")
@RequiredArgsConstructor
public class PropertyController {

    private final PropertyService propertyService;

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<PropertyResponse>>> getAllProperties(
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(
                ApiResponse.success("Properties retrieved", propertyService.getAllProperties(pageable)));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<PagedResponse<PropertyResponse>>> searchProperties(
            @RequestParam(required = false) PriceRange priceRange,
            @RequestParam(required = false) @Min(value = 1, message = "Minimum bedrooms must be at least 1") Integer minBedrooms,
            @RequestParam(required = false) @Min(value = 1, message = "Maximum bedrooms must be at least 1") Integer maxBedrooms,
            @RequestParam(required = false) Boolean hasPool,
            @RequestParam(required = false) LocationRating locationRating,
            @RequestParam(required = false) ConditionStatus conditionStatus,
            @RequestParam(required = false) Double maxDistanceHealthcare,
            @RequestParam(required = false) Double maxFireResponseTime,
            @RequestParam(required = false) CommunityEnvironment communityEnvironment,
            @RequestParam(required = false) Boolean hasSecurityGuard,
            @RequestParam(required = false) Boolean hasGatedEntry,
            @RequestParam(required = false) Boolean hasCctv,
            @RequestParam(required = false) Boolean hasBiometricAccess,
            @RequestParam(required = false) Boolean hasIntercom,
            @RequestParam(required = false) Boolean femaleOnlyFloors,
            @RequestParam(required = false) Boolean visitorLoggingPolicy,
            @RequestParam(required = false) Double landmarkLat,
            @RequestParam(required = false) Double landmarkLng,
            @RequestParam(required = false) @DecimalMin(value = "1.0", message = "Max commute minutes must be at least 1") Double maxCommuteMinutes,
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        PagedResponse<PropertyResponse> results = propertyService.searchProperties(
                priceRange, minBedrooms, maxBedrooms, hasPool, locationRating, conditionStatus,
                maxDistanceHealthcare, maxFireResponseTime, communityEnvironment,
                hasSecurityGuard, hasGatedEntry, hasCctv, hasBiometricAccess, hasIntercom,
                femaleOnlyFloors, visitorLoggingPolicy, landmarkLat, landmarkLng, maxCommuteMinutes, pageable);
        return ResponseEntity.ok(ApiResponse.success("Properties matched", results));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PropertyResponse>> getProperty(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Property retrieved", propertyService.getProperty(id)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<ApiResponse<PropertyResponse>> createProperty(@Valid @RequestBody PropertyRequest request) {
        PropertyResponse property = propertyService.createProperty(request);
        log.info("Property created: id={}", property.id());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Property created", property));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<PropertyResponse>> updateProperty(
            @PathVariable Long id, @Valid @RequestBody PropertyRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Property updated", propertyService.updateProperty(id, request)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteProperty(@PathVariable Long id) {
        propertyService.deleteProperty(id);
        return ResponseEntity.ok(ApiResponse.success("Property deleted"));
    }

    @GetMapping("/{id}/photos")
    public ResponseEntity<ApiResponse<List<PropertyPhotoResponse>>> getPropertyPhotos(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Property photos retrieved", propertyService.listPropertyPhotos(id)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/{id}/photos")
    public ResponseEntity<ApiResponse<PropertyPhotoResponse>> addPropertyPhoto(
            @PathVariable Long id, @Valid @RequestBody PropertyPhotoRequest request) {
        PropertyPhotoResponse photo = propertyService.addPropertyPhoto(id, request);
        log.info("Property photo added: propertyId={}, category={}", id, request.category());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Property photo added", photo));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}/photos/{photoId}")
    public ResponseEntity<ApiResponse<Void>> deletePropertyPhoto(
            @PathVariable Long id, @PathVariable Long photoId) {
        propertyService.deletePropertyPhoto(id, photoId);
        log.info("Property photo deleted: propertyId={}, photoId={}", id, photoId);
        return ResponseEntity.ok(ApiResponse.success("Property photo deleted"));
    }
}
