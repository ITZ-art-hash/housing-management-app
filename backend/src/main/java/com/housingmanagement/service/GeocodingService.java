package com.housingmanagement.service;

import com.housingmanagement.dto.response.GeocodeResultResponse;
import com.housingmanagement.exception.BadRequestException;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Address -> coordinates lookups via the free Nominatim (OpenStreetMap) search API — no API
 * key required, but their usage policy expects a small, well-behaved client: an identifying
 * User-Agent header and no hammering of identical queries. Results are cached in-memory per
 * query string for the lifetime of the app to keep repeat lookups (e.g. re-opening the same
 * property's edit form) off the network entirely.
 */
@Slf4j
@Service
public class GeocodingService {

    private static final int RESULT_LIMIT = 5;

    private final RestClient restClient;
    private final Map<String, List<GeocodeResultResponse>> cache = new ConcurrentHashMap<>();

    public GeocodingService(
            @Value("${app.nominatim.base-url}") String baseUrl,
            @Value("${app.nominatim.user-agent}") String userAgent) {
        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .defaultHeader("User-Agent", userAgent)
                .build();
    }

    public List<GeocodeResultResponse> search(String query) {
        if (query == null || query.isBlank()) {
            throw new BadRequestException("Search query is required");
        }
        String normalizedQuery = query.trim();

        List<GeocodeResultResponse> cached = cache.get(normalizedQuery);
        if (cached != null) {
            return cached;
        }

        try {
            NominatimResult[] results = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/search")
                            .queryParam("q", normalizedQuery)
                            .queryParam("format", "json")
                            .queryParam("limit", RESULT_LIMIT)
                            .build())
                    .retrieve()
                    .body(NominatimResult[].class);

            List<GeocodeResultResponse> mapped = results == null ? List.of()
                    : List.of(results).stream()
                        .map(r -> new GeocodeResultResponse(
                                Double.parseDouble(r.lat()),
                                Double.parseDouble(r.lon()),
                                r.displayName()))
                        .toList();

            cache.put(normalizedQuery, mapped);
            return mapped;
        } catch (Exception e) {
            log.warn("Geocoding lookup failed for query='{}'", normalizedQuery, e);
            throw new BadRequestException("Could not look up that address right now — please try again");
        }
    }

    private record NominatimResult(
            String lat,
            String lon,
            @JsonProperty("display_name") String displayName
    ) {
    }
}
