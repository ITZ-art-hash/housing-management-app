package com.housingmanagement.controller;

import com.housingmanagement.dto.request.InitiateGoLiveRequest;
import com.housingmanagement.dto.request.PropertyPhotoRequest;
import com.housingmanagement.dto.request.PropertyRequest;
import com.housingmanagement.dto.request.UpdatePropertyStatusRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.GoLiveResponse;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.PropertyPhotoResponse;
import com.housingmanagement.dto.response.PropertyResponse;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.FurnishedStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PriceRange;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.service.PaymentService;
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
    private final PaymentService paymentService;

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
            @RequestParam(required = false) Boolean hasWesternBathroom,
            @RequestParam(required = false) Boolean hasIndianBathroom,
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
            @RequestParam(required = false) Boolean isSharedProperty,
            @RequestParam(required = false) Boolean hasGym,
            @RequestParam(required = false) Boolean hasElevator,
            @RequestParam(required = false) Boolean hasParking,
            @RequestParam(required = false) Boolean hasSecurity,
            @RequestParam(required = false) FurnishedStatus furnishedStatus,
            @RequestParam(required = false) Boolean hasAc,
            @RequestParam(required = false) Boolean hasInternet,
            @RequestParam(required = false) Boolean hasWashingMachine,
            @RequestParam(required = false) Boolean hasRefrigerator,
            @RequestParam(required = false) Boolean hasSwimmingPool,
            @RequestParam(required = false) Boolean hasGarden,
            @RequestParam(required = false) Boolean hasClubhouse,
            @RequestParam(required = false) Boolean allowsPets,
            @RequestParam(required = false) Boolean hasPowerBackup,
            @RequestParam(required = false) Boolean hasFireSafety,
            @RequestParam(required = false) Boolean hasAtmNearby,
            @RequestParam(required = false) Boolean nearWellKnownPlace,
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        PagedResponse<PropertyResponse> results = propertyService.searchProperties(
                priceRange, minBedrooms, maxBedrooms, hasPool, hasWesternBathroom, hasIndianBathroom,
                locationRating, conditionStatus,
                maxDistanceHealthcare, maxFireResponseTime, communityEnvironment,
                hasSecurityGuard, hasGatedEntry, hasCctv, hasBiometricAccess, hasIntercom,
                femaleOnlyFloors, visitorLoggingPolicy, landmarkLat, landmarkLng, maxCommuteMinutes,
                isSharedProperty,
                hasGym, hasElevator, hasParking, hasSecurity, furnishedStatus, hasAc, hasInternet,
                hasWashingMachine, hasRefrigerator, hasSwimmingPool, hasGarden, hasClubhouse,
                allowsPets, hasPowerBackup, hasFireSafety, hasAtmNearby, nearWellKnownPlace,
                pageable);
        return ResponseEntity.ok(ApiResponse.success("Properties matched", results));
    }

    // Public, unauthenticated browsing endpoint — see SecurityConfig.PUBLIC_URLS. Only returns
    // live (active + AVAILABLE) properties; PropertyService.getPublicProperties enforces that.
    @GetMapping("/public")
    public ResponseEntity<ApiResponse<PagedResponse<PropertyResponse>>> getPublicProperties(
            @PageableDefault(size = 200, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(
                ApiResponse.success("Properties retrieved", propertyService.getPublicProperties(pageable)));
    }

    @PreAuthorize("hasRole('RENTER') or hasRole('ADMIN')")
    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<PagedResponse<PropertyResponse>>> getMyProperties(
            @RequestParam(required = false) PropertyStatus status,
            @RequestParam(required = false) String titleOrCity,
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(
                ApiResponse.success("Your properties retrieved", propertyService.getMyProperties(status, titleOrCity, pageable)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PropertyResponse>> getProperty(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Property retrieved", propertyService.getProperty(id)));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('RENTER')")
    @PostMapping
    public ResponseEntity<ApiResponse<PropertyResponse>> createProperty(@Valid @RequestBody PropertyRequest request) {
        PropertyResponse property = propertyService.createProperty(request);
        log.info("Property created: id={}", property.id());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Property created", property));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('RENTER')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<PropertyResponse>> updateProperty(
            @PathVariable Long id, @Valid @RequestBody PropertyRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Property updated", propertyService.updateProperty(id, request)));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('RENTER')")
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<PropertyResponse>> updatePropertyStatus(
            @PathVariable Long id, @Valid @RequestBody UpdatePropertyStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                "Property status updated", propertyService.updatePropertyActiveStatus(id, request.active())));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('RENTER')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteProperty(@PathVariable Long id) {
        propertyService.deleteProperty(id);
        return ResponseEntity.ok(ApiResponse.success("Property deleted"));
    }

    // Simulated payment / "Go Live" flow — see PaymentService for details. RENTER-owner or ADMIN
    // (admins have unrestricted access to every property, same as update/delete above).
    @PreAuthorize("hasRole('RENTER') or hasRole('ADMIN')")
    @PostMapping("/{id}/go-live")
    public ResponseEntity<ApiResponse<GoLiveResponse>> goLive(
            @PathVariable Long id, @Valid @RequestBody InitiateGoLiveRequest request) {
        GoLiveResponse response = paymentService.goLive(id, request);
        log.info("Go-live processed for property id={}: requiredPayment={}", id, response.requiredPayment());
        return ResponseEntity.ok(ApiResponse.success("Go-live processed", response));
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
