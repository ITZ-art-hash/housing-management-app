package com.housingmanagement.controller;

import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.MatchResultResponse;
import com.housingmanagement.service.MatchingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/match")
@RequiredArgsConstructor
public class MatchController {

    private final MatchingService matchingService;

    @GetMapping("/tenant/{tenantId}")
    public ResponseEntity<ApiResponse<List<MatchResultResponse>>> getMatchesForTenant(@PathVariable Long tenantId) {
        return ResponseEntity.ok(ApiResponse.success("Matches retrieved", matchingService.getMatches(tenantId)));
    }
}
