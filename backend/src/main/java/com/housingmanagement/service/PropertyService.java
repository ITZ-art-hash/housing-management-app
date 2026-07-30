package com.housingmanagement.service;

import com.housingmanagement.dto.request.PropertyPhotoRequest;
import com.housingmanagement.dto.request.PropertyRequest;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.PropertyPhotoResponse;
import com.housingmanagement.dto.response.PropertyResponse;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.PropertyPhoto;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PriceRange;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.PropertyPhotoRepository;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.PropertySpecifications;
import com.housingmanagement.repository.SafetyReviewRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PropertyService {

    private final PropertyRepository propertyRepository;
    private final PropertyPhotoRepository propertyPhotoRepository;
    private final SafetyReviewRepository safetyReviewRepository;
    private final CloudinaryService cloudinaryService;

    @Transactional(readOnly = true)
    public PagedResponse<PropertyResponse> getAllProperties(Pageable pageable) {
        log.debug("Fetching properties page {} (size {})", pageable.getPageNumber(), pageable.getPageSize());
        return PagedResponse.from(attachPhotosAndSafety(propertyRepository.findAll(pageable)));
    }

    @Transactional(readOnly = true)
    public PropertyResponse getProperty(Long id) {
        Property property = findPropertyOrThrow(id);
        SafetyReviewRepository.PropertySafetyAggregate aggregate = safetyReviewRepository
                .aggregateByPropertyIds(List.of(id)).stream().findFirst().orElse(null);
        Double avgRating = aggregate == null ? null : aggregate.getAvgRating();
        long reviewCount = aggregate == null ? 0L : aggregate.getReviewCount();
        return PropertyResponse.from(property, listPropertyPhotos(id), avgRating, reviewCount);
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public PropertyResponse createProperty(PropertyRequest request) {
        Property property = Property.builder()
                .title(request.title())
                .address(request.address())
                .city(request.city())
                .state(request.state())
                .zipCode(request.zipCode())
                .phone(request.phone())
                .price(request.price())
                .bedrooms(request.bedrooms())
                .bathrooms(request.bathrooms())
                .areaSqft(request.areaSqft())
                .status(request.status())
                .description(request.description())
                .floors(request.floors())
                .hasPool(request.hasPool())
                .yearBuilt(request.yearBuilt())
                .conditionStatus(request.conditionStatus())
                .integrityScore(request.integrityScore())
                .underRenovation(request.underRenovation())
                .renovationStage(request.underRenovation() ? request.renovationStage() : null)
                .locationRating(request.locationRating())
                .distanceToHealthcare(request.distanceToHealthcare())
                .distanceToEducation(request.distanceToEducation())
                .distanceToMajorRoads(request.distanceToMajorRoads())
                .fireDepartmentResponseTime(request.fireDepartmentResponseTime())
                .communityEnvironment(request.communityEnvironment())
                .socialEnvironment(request.socialEnvironment())
                .hasSecurityGuard(request.hasSecurityGuard())
                .hasGatedEntry(request.hasGatedEntry())
                .hasCctv(request.hasCctv())
                .hasBiometricAccess(request.hasBiometricAccess())
                .hasIntercom(request.hasIntercom())
                .femaleOnlyFloors(request.femaleOnlyFloors())
                .visitorLoggingPolicy(request.visitorLoggingPolicy())
                .maintenanceFee(request.maintenanceFee())
                .hoaFee(request.hoaFee())
                .estimatedUtilities(request.estimatedUtilities())
                .securityDeposit(request.securityDeposit())
                .latitude(request.latitude())
                .longitude(request.longitude())
                .build();

        Property saved = propertyRepository.save(property);
        log.info("Created property id={}", saved.getId());
        return PropertyResponse.from(saved);
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public PropertyResponse updateProperty(Long id, PropertyRequest request) {
        Property property = findPropertyOrThrow(id);
        property.setTitle(request.title());
        property.setAddress(request.address());
        property.setCity(request.city());
        property.setState(request.state());
        property.setZipCode(request.zipCode());
        property.setPhone(request.phone());
        property.setPrice(request.price());
        property.setBedrooms(request.bedrooms());
        property.setBathrooms(request.bathrooms());
        property.setAreaSqft(request.areaSqft());
        property.setStatus(request.status());
        property.setDescription(request.description());
        property.setFloors(request.floors());
        property.setHasPool(request.hasPool());
        property.setYearBuilt(request.yearBuilt());
        property.setConditionStatus(request.conditionStatus());
        property.setIntegrityScore(request.integrityScore());
        property.setUnderRenovation(request.underRenovation());
        property.setRenovationStage(request.underRenovation() ? request.renovationStage() : null);
        property.setLocationRating(request.locationRating());
        property.setDistanceToHealthcare(request.distanceToHealthcare());
        property.setDistanceToEducation(request.distanceToEducation());
        property.setDistanceToMajorRoads(request.distanceToMajorRoads());
        property.setFireDepartmentResponseTime(request.fireDepartmentResponseTime());
        property.setCommunityEnvironment(request.communityEnvironment());
        property.setSocialEnvironment(request.socialEnvironment());
        property.setHasSecurityGuard(request.hasSecurityGuard());
        property.setHasGatedEntry(request.hasGatedEntry());
        property.setHasCctv(request.hasCctv());
        property.setHasBiometricAccess(request.hasBiometricAccess());
        property.setHasIntercom(request.hasIntercom());
        property.setFemaleOnlyFloors(request.femaleOnlyFloors());
        property.setVisitorLoggingPolicy(request.visitorLoggingPolicy());
        property.setMaintenanceFee(request.maintenanceFee());
        property.setHoaFee(request.hoaFee());
        property.setEstimatedUtilities(request.estimatedUtilities());
        property.setSecurityDeposit(request.securityDeposit());
        property.setLatitude(request.latitude());
        property.setLongitude(request.longitude());

        log.info("Updated property id={}", id);
        return PropertyResponse.from(property);
    }

    @Transactional(readOnly = true)
    public List<PropertyPhotoResponse> listPropertyPhotos(Long propertyId) {
        findPropertyOrThrow(propertyId);
        return propertyPhotoRepository.findByPropertyIdOrderBySortOrderAscIdAsc(propertyId).stream()
                .map(PropertyPhotoResponse::from)
                .toList();
    }

    @Transactional
    public PropertyPhotoResponse addPropertyPhoto(Long propertyId, PropertyPhotoRequest request) {
        Property property = findPropertyOrThrow(propertyId);
        PropertyPhoto photo = PropertyPhoto.builder()
                .property(property)
                .category(request.category())
                .customLabel(request.customLabel())
                .url(request.url())
                .publicId(request.publicId())
                .sortOrder((int) propertyPhotoRepository.countByPropertyId(propertyId))
                .build();
        PropertyPhoto saved = propertyPhotoRepository.save(photo);
        log.info("Added {} photo for property id={}", request.category(), propertyId);
        return PropertyPhotoResponse.from(saved);
    }

    @Transactional
    public void deletePropertyPhoto(Long propertyId, Long photoId) {
        PropertyPhoto photo = propertyPhotoRepository.findByIdAndPropertyId(photoId, propertyId)
                .orElseThrow(() -> new ResourceNotFoundException("PropertyPhoto", "id", photoId));
        cloudinaryService.destroy(photo.getPublicId());
        propertyPhotoRepository.delete(photo);
        log.info("Deleted photo id={} for property id={}", photoId, propertyId);
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public void deleteProperty(Long id) {
        Property property = findPropertyOrThrow(id);
        property.setDeleted(true);
        log.info("Deleted property id={}", id);
    }

    // Assumed average transit speed (km/h) used to convert a tenant's "max commute minutes"
    // into a straight-line search radius. There's no real transit-routing API wired into this
    // project (that needs a paid external service + API key), so this is a rough estimate, not
    // an actual travel-time calculation.
    private static final double ASSUMED_TRANSIT_SPEED_KMH = 25.0;

    @Transactional(readOnly = true)
    public PagedResponse<PropertyResponse> searchProperties(
            PriceRange priceRange, Integer minBedrooms, Integer maxBedrooms, Boolean hasPool,
            LocationRating locationRating, ConditionStatus conditionStatus,
            Double maxDistanceHealthcare, Double maxFireResponseTime,
            CommunityEnvironment communityEnvironment,
            Boolean hasSecurityGuard, Boolean hasGatedEntry, Boolean hasCctv,
            Boolean hasBiometricAccess, Boolean hasIntercom, Boolean femaleOnlyFloors,
            Boolean visitorLoggingPolicy,
            Double landmarkLat, Double landmarkLng, Double maxCommuteMinutes, Pageable pageable) {

        Double maxCommuteDistanceKm = (landmarkLat != null && landmarkLng != null && maxCommuteMinutes != null)
                ? (maxCommuteMinutes / 60.0) * ASSUMED_TRANSIT_SPEED_KMH
                : null;

        Specification<Property> spec = Specification.allOf(List.of(
                PropertySpecifications.priceRange(priceRange),
                PropertySpecifications.minBedrooms(minBedrooms),
                PropertySpecifications.maxBedrooms(maxBedrooms),
                PropertySpecifications.hasPool(hasPool),
                PropertySpecifications.locationRating(locationRating),
                PropertySpecifications.conditionStatus(conditionStatus),
                PropertySpecifications.maxDistanceHealthcare(maxDistanceHealthcare),
                PropertySpecifications.maxFireResponseTime(maxFireResponseTime),
                PropertySpecifications.communityEnvironment(communityEnvironment),
                PropertySpecifications.hasSecurityGuard(hasSecurityGuard),
                PropertySpecifications.hasGatedEntry(hasGatedEntry),
                PropertySpecifications.hasCctv(hasCctv),
                PropertySpecifications.hasBiometricAccess(hasBiometricAccess),
                PropertySpecifications.hasIntercom(hasIntercom),
                PropertySpecifications.femaleOnlyFloors(femaleOnlyFloors),
                PropertySpecifications.visitorLoggingPolicy(visitorLoggingPolicy),
                PropertySpecifications.withinCommuteDistance(landmarkLat, landmarkLng, maxCommuteDistanceKm)));

        return PagedResponse.from(attachPhotosAndSafety(propertyRepository.findAll(spec, pageable)));
    }

    private Page<PropertyResponse> attachPhotosAndSafety(Page<Property> page) {
        List<Long> ids = page.getContent().stream().map(Property::getId).toList();
        Map<Long, List<PropertyPhotoResponse>> photosByPropertyId = propertyPhotoRepository
                .findByPropertyIdInOrderBySortOrderAscIdAsc(ids).stream()
                .collect(Collectors.groupingBy(
                        p -> p.getProperty().getId(),
                        Collectors.mapping(PropertyPhotoResponse::from, Collectors.toList())));
        Map<Long, SafetyReviewRepository.PropertySafetyAggregate> safetyByPropertyId = ids.isEmpty()
                ? Map.of()
                : safetyReviewRepository.aggregateByPropertyIds(ids).stream()
                        .collect(Collectors.toMap(SafetyReviewRepository.PropertySafetyAggregate::getPropertyId, a -> a));
        return page.map(p -> {
            SafetyReviewRepository.PropertySafetyAggregate aggregate = safetyByPropertyId.get(p.getId());
            Double avgRating = aggregate == null ? null : aggregate.getAvgRating();
            long reviewCount = aggregate == null ? 0L : aggregate.getReviewCount();
            return PropertyResponse.from(p, photosByPropertyId.getOrDefault(p.getId(), List.of()), avgRating, reviewCount);
        });
    }

    private Property findPropertyOrThrow(Long id) {
        return propertyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Property", "id", id));
    }
}
