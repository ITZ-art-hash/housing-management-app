package com.housingmanagement.analytics;

import com.housingmanagement.dto.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/analytics")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class PropertyAnalyticsController {

    private final PropertyAnalyticsService propertyAnalyticsService;

    @GetMapping("/avg-price-by-range")
    public ResponseEntity<ApiResponse<List<AvgPriceByRangeResponse>>> getAvgPriceByRange() {
        return ResponseEntity.ok(ApiResponse.success("Average price by range retrieved", propertyAnalyticsService.getAvgPriceByRange()));
    }

    @GetMapping("/occupancy-by-bedrooms")
    public ResponseEntity<ApiResponse<List<OccupancyByBedroomsResponse>>> getOccupancyByBedrooms() {
        return ResponseEntity.ok(ApiResponse.success("Occupancy by bedrooms retrieved", propertyAnalyticsService.getOccupancyByBedrooms()));
    }

    @GetMapping("/condition-vs-price-correlation")
    public ResponseEntity<ApiResponse<List<ConditionPriceCorrelationResponse>>> getConditionVsPriceCorrelation() {
        return ResponseEntity.ok(ApiResponse.success("Condition vs price correlation retrieved", propertyAnalyticsService.getConditionVsPriceCorrelation()));
    }

    @GetMapping("/top-demanded-features")
    public ResponseEntity<ApiResponse<List<TopDemandedFeatureResponse>>> getTopDemandedFeatures() {
        return ResponseEntity.ok(ApiResponse.success("Top demanded features retrieved", propertyAnalyticsService.getTopDemandedFeatures()));
    }
}
