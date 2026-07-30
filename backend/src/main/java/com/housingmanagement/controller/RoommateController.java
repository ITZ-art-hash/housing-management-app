package com.housingmanagement.controller;

import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.RoommateMatchResponse;
import com.housingmanagement.service.RoommateMatchingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/roommates")
@RequiredArgsConstructor
public class RoommateController {

    private final RoommateMatchingService roommateMatchingService;

    @GetMapping("/tenant/{tenantId}")
    public ResponseEntity<ApiResponse<List<RoommateMatchResponse>>> getRoommateMatchesForTenant(@PathVariable Long tenantId) {
        return ResponseEntity.ok(ApiResponse.success("Roommate matches retrieved", roommateMatchingService.getRoommateMatches(tenantId)));
    }
}
