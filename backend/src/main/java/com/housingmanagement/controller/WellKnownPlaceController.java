package com.housingmanagement.controller;

import com.housingmanagement.dto.request.WellKnownPlaceRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.WellKnownPlaceResponse;
import com.housingmanagement.service.WellKnownPlaceService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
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
@RequestMapping("/api/v1/places")
@RequiredArgsConstructor
public class WellKnownPlaceController {

    private final WellKnownPlaceService wellKnownPlaceService;

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<WellKnownPlaceResponse>>> getActivePlaces(
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success("Places retrieved", wellKnownPlaceService.getActivePlaces(pageable)));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<WellKnownPlaceResponse>>> search(@RequestParam String query) {
        return ResponseEntity.ok(ApiResponse.success("Places matched", wellKnownPlaceService.search(query)));
    }

    @GetMapping("/nearby")
    public ResponseEntity<ApiResponse<List<WellKnownPlaceResponse>>> findNearby(
            @RequestParam @NotNull Double latitude,
            @RequestParam @NotNull Double longitude,
            @RequestParam @NotNull Double radiusKm) {
        return ResponseEntity.ok(ApiResponse.success(
                "Nearby places retrieved", wellKnownPlaceService.findNearby(latitude, longitude, radiusKm)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<ApiResponse<WellKnownPlaceResponse>> create(@Valid @RequestBody WellKnownPlaceRequest request) {
        WellKnownPlaceResponse place = wellKnownPlaceService.create(request);
        log.info("Well-known place created: id={}", place.id());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Place created", place));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<WellKnownPlaceResponse>> update(
            @PathVariable Long id, @Valid @RequestBody WellKnownPlaceRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Place updated", wellKnownPlaceService.update(id, request)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        wellKnownPlaceService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Place deleted"));
    }
}
