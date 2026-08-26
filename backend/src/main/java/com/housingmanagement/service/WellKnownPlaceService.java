package com.housingmanagement.service;

import com.housingmanagement.dto.request.WellKnownPlaceRequest;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.WellKnownPlaceResponse;
import com.housingmanagement.entity.WellKnownPlace;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.WellKnownPlaceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class WellKnownPlaceService {

    private final WellKnownPlaceRepository wellKnownPlaceRepository;

    @Transactional(readOnly = true)
    public PagedResponse<WellKnownPlaceResponse> getActivePlaces(Pageable pageable) {
        return PagedResponse.from(wellKnownPlaceRepository.findByActiveTrue(pageable).map(WellKnownPlaceResponse::from));
    }

    @Transactional(readOnly = true)
    public List<WellKnownPlaceResponse> search(String query) {
        if (query == null || query.isBlank()) {
            return List.of();
        }
        return wellKnownPlaceRepository.findByActiveTrueAndNameContainingIgnoreCase(query).stream()
                .map(WellKnownPlaceResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WellKnownPlaceResponse> findNearby(Double latitude, Double longitude, Double radiusKm) {
        return wellKnownPlaceRepository.findNearby(latitude, longitude, radiusKm).stream()
                .map(WellKnownPlaceResponse::from)
                .toList();
    }

    @Transactional
    public WellKnownPlaceResponse create(WellKnownPlaceRequest request) {
        WellKnownPlace place = WellKnownPlace.builder()
                .name(request.name())
                .description(request.description())
                .latitude(request.latitude())
                .longitude(request.longitude())
                .city(request.city())
                .state(request.state())
                .category(request.category())
                .build();
        WellKnownPlace saved = wellKnownPlaceRepository.save(place);
        log.info("Created well-known place id={}", saved.getId());
        return WellKnownPlaceResponse.from(saved);
    }

    @Transactional
    public WellKnownPlaceResponse update(Long id, WellKnownPlaceRequest request) {
        WellKnownPlace place = findOrThrow(id);
        place.setName(request.name());
        place.setDescription(request.description());
        place.setLatitude(request.latitude());
        place.setLongitude(request.longitude());
        place.setCity(request.city());
        place.setState(request.state());
        place.setCategory(request.category());
        log.info("Updated well-known place id={}", id);
        return WellKnownPlaceResponse.from(place);
    }

    @Transactional
    public void delete(Long id) {
        WellKnownPlace place = findOrThrow(id);
        place.setDeleted(true);
        log.info("Deleted well-known place id={}", id);
    }

    private WellKnownPlace findOrThrow(Long id) {
        return wellKnownPlaceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("WellKnownPlace", "id", id));
    }
}
