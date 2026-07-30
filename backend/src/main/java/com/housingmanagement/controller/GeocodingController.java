package com.housingmanagement.controller;

import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.GeocodeResultResponse;
import com.housingmanagement.service.GeocodingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/geocode")
@RequiredArgsConstructor
public class GeocodingController {

    private final GeocodingService geocodingService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<GeocodeResultResponse>>> search(@RequestParam String query) {
        return ResponseEntity.ok(ApiResponse.success("Geocode results retrieved", geocodingService.search(query)));
    }
}
