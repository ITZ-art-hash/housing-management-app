package com.housingmanagement.analytics;

import com.housingmanagement.dto.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/analytics/renter")
@PreAuthorize("hasRole('RENTER') or hasRole('ADMIN')")
@RequiredArgsConstructor
public class RenterAnalyticsController {

    private final RenterAnalyticsService renterAnalyticsService;

    @GetMapping("/overview")
    public ResponseEntity<ApiResponse<RenterOverviewResponse>> getOverview(
            @RequestParam(defaultValue = "30") int rangeDays) {
        return ResponseEntity.ok(ApiResponse.success("Renter overview retrieved", renterAnalyticsService.getOverview(rangeDays)));
    }

    @GetMapping("/views-timeseries")
    public ResponseEntity<ApiResponse<List<ViewsTimeseriesPointResponse>>> getViewsTimeseries(
            @RequestParam(defaultValue = "30") int rangeDays) {
        return ResponseEntity.ok(ApiResponse.success("Views timeseries retrieved", renterAnalyticsService.getViewsTimeseries(rangeDays)));
    }

    @GetMapping("/inquiries-timeseries")
    public ResponseEntity<ApiResponse<List<InquiriesTimeseriesPointResponse>>> getInquiriesTimeseries(
            @RequestParam(defaultValue = "30") int rangeDays) {
        return ResponseEntity.ok(ApiResponse.success("Inquiries timeseries retrieved", renterAnalyticsService.getInquiriesTimeseries(rangeDays)));
    }

    @GetMapping("/inquiries-by-property")
    public ResponseEntity<ApiResponse<List<InquiriesByPropertyResponse>>> getInquiriesByProperty(
            @RequestParam(defaultValue = "30") int rangeDays) {
        return ResponseEntity.ok(ApiResponse.success("Inquiries by property retrieved", renterAnalyticsService.getInquiriesByProperty(rangeDays)));
    }
}
