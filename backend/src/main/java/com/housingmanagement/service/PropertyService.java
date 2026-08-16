package com.housingmanagement.service;

import com.housingmanagement.dto.request.PropertyPhotoRequest;
import com.housingmanagement.dto.request.PropertyRequest;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.PropertyPhotoResponse;
import com.housingmanagement.dto.response.PropertyResponse;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.PropertyPhoto;
import com.housingmanagement.entity.PropertyViewEvent;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.AtmType;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.CourtType;
import com.housingmanagement.enums.FurnishedStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.ParkingType;
import com.housingmanagement.enums.PriceRange;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.RenterVerificationStatus;
import com.housingmanagement.enums.Role;
import com.housingmanagement.enums.RoomType;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.PropertyPhotoRepository;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.PropertySpecifications;
import com.housingmanagement.repository.PropertyViewEventRepository;
import com.housingmanagement.repository.SafetyReviewRepository;
import com.housingmanagement.repository.SavedPropertyRepository;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PropertyService {

    private final PropertyRepository propertyRepository;
    private final PropertyPhotoRepository propertyPhotoRepository;
    private final SafetyReviewRepository safetyReviewRepository;
    private final CloudinaryService cloudinaryService;
    private final UserRepository userRepository;
    private final PropertyViewEventRepository propertyViewEventRepository;
    private final SavedPropertyRepository savedPropertyRepository;

    @Transactional(readOnly = true)
    public PagedResponse<PropertyResponse> getAllProperties(Pageable pageable) {
        log.debug("Fetching properties page {} (size {})", pageable.getPageNumber(), pageable.getPageSize());
        return PagedResponse.from(attachPhotosAndSafety(propertyRepository.findAll(pageable)));
    }

    @Transactional
    public PropertyResponse getProperty(Long id) {
        Property property = findPropertyOrThrow(id);
        if (!isOwnerOrAdmin(property)) {
            recordView(property);
        }
        SafetyReviewRepository.PropertySafetyAggregate aggregate = safetyReviewRepository
                .aggregateByPropertyIds(List.of(id)).stream().findFirst().orElse(null);
        Double avgRating = aggregate == null ? null : aggregate.getAvgRating();
        long reviewCount = aggregate == null ? 0L : aggregate.getReviewCount();
        long favoriteCount = savedPropertyRepository.countByProperty_Id(id);
        return PropertyResponse.from(property, listPropertyPhotos(id), avgRating, reviewCount, favoriteCount);
    }

    // Public, unauthenticated listing — only properties the owner has taken live and that are
    // still available (not already rented/sold). Kept as its own method/endpoint (rather than
    // filtering getAllProperties) so existing authenticated tenant/admin views are unaffected.
    @Transactional(readOnly = true)
    public PagedResponse<PropertyResponse> getPublicProperties(Pageable pageable) {
        Specification<Property> spec = Specification.allOf(List.of(
                PropertySpecifications.isActive(true),
                PropertySpecifications.hasStatus(PropertyStatus.AVAILABLE)));
        return PagedResponse.from(attachPhotosAndSafety(propertyRepository.findAll(spec, pageable)));
    }

    @Transactional(readOnly = true)
    public PagedResponse<PropertyResponse> getMyProperties(
            PropertyStatus status, String titleOrCity, Pageable pageable) {
        User owner = currentUser();
        Specification<Property> spec = Specification.allOf(List.of(
                PropertySpecifications.ownedBy(owner.getId()),
                PropertySpecifications.hasStatus(status),
                PropertySpecifications.titleOrCityContains(titleOrCity)));
        return PagedResponse.from(attachPhotosAndSafety(propertyRepository.findAll(spec, pageable)));
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public PropertyResponse createProperty(PropertyRequest request) {
        User current = currentUser();
        User owner = resolveOwnerForCreate(current, request);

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
                .hasWesternBathroom(request.hasWesternBathroom())
                .hasIndianBathroom(request.hasIndianBathroom())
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
                .owner(owner)
                .maxRoommates(request.maxRoommates())
                .sharedProperty(Boolean.TRUE.equals(request.isSharedProperty()))
                .rentPerRoom(request.rentPerRoom())
                .availableRooms(request.availableRooms())
                .furnishedStatus(request.furnishedStatus())
                .roomTypes(parseRoomTypes(request.roomTypes()))
                .hasGym(Boolean.TRUE.equals(request.hasGym()))
                .hasElevator(Boolean.TRUE.equals(request.hasElevator()))
                .numberOfFloors(request.numberOfFloors())
                .hasPlayArea(Boolean.TRUE.equals(request.hasPlayArea()))
                .hasParking(Boolean.TRUE.equals(request.hasParking()))
                .hasCarParking(Boolean.TRUE.equals(request.hasCarParking()))
                .parkingType(request.parkingType())
                .hasSecurity(Boolean.TRUE.equals(request.hasSecurity()))
                .hasPowerBackup(Boolean.TRUE.equals(request.hasPowerBackup()))
                .nearestParkDistance(request.nearestParkDistance())
                .nearestParkName(request.nearestParkName())
                .hasCommunityCourt(Boolean.TRUE.equals(request.hasCommunityCourt()))
                .courtTypes(parseCourtTypes(request.courtTypes()))
                .distanceToRailway(request.distanceToRailway())
                .distanceToBusStop(request.distanceToBusStop())
                .distanceToAirport(request.distanceToAirport())
                .nearWellKnownPlace(Boolean.TRUE.equals(request.nearWellKnownPlace()))
                .wellKnownPlaceName(request.wellKnownPlaceName())
                .wellKnownPlaceDistance(request.wellKnownPlaceDistance())
                .hasWaterSupply(Boolean.TRUE.equals(request.hasWaterSupply()))
                .hasElectricity(Boolean.TRUE.equals(request.hasElectricity()))
                .hasUps(Boolean.TRUE.equals(request.hasUps()))
                .hasInverter(Boolean.TRUE.equals(request.hasInverter()))
                .hasGasConnection(Boolean.TRUE.equals(request.hasGasConnection()))
                .hasInternet(Boolean.TRUE.equals(request.hasInternet()))
                .internetProvider(request.internetProvider())
                .hasAc(Boolean.TRUE.equals(request.hasAc()))
                .hasHeater(Boolean.TRUE.equals(request.hasHeater()))
                .hasGeyser(Boolean.TRUE.equals(request.hasGeyser()))
                .hasWashingMachine(Boolean.TRUE.equals(request.hasWashingMachine()))
                .hasRefrigerator(Boolean.TRUE.equals(request.hasRefrigerator()))
                .hasMicrowave(Boolean.TRUE.equals(request.hasMicrowave()))
                .hasRo(Boolean.TRUE.equals(request.hasRo()))
                .hasAtmNearby(Boolean.TRUE.equals(request.hasAtmNearby()))
                .atmDistance(request.atmDistance())
                .atmType(request.atmType())
                .nearestBankName(request.nearestBankName())
                .bankDistance(request.bankDistance())
                .hasUpiAvailability(Boolean.TRUE.equals(request.hasUpiAvailability()))
                .hasGarden(Boolean.TRUE.equals(request.hasGarden()))
                .hasBalcony(Boolean.TRUE.equals(request.hasBalcony()))
                .hasTerrace(Boolean.TRUE.equals(request.hasTerrace()))
                .hasSwimmingPool(Boolean.TRUE.equals(request.hasSwimmingPool()))
                .hasClubhouse(Boolean.TRUE.equals(request.hasClubhouse()))
                .hasCommunityHall(Boolean.TRUE.equals(request.hasCommunityHall()))
                .hasChildrenPlayArea(Boolean.TRUE.equals(request.hasChildrenPlayArea()))
                .hasJoggingTrack(Boolean.TRUE.equals(request.hasJoggingTrack()))
                .hasYogaDeck(Boolean.TRUE.equals(request.hasYogaDeck()))
                .distanceToMetro(request.distanceToMetro())
                .distanceToHighway(request.distanceToHighway())
                .nearestHighwayName(request.nearestHighwayName())
                .hasBusService(Boolean.TRUE.equals(request.hasBusService()))
                .busRouteNumbers(parseBusRouteNumbers(request.busRouteNumbers()))
                .hasAutoStand(Boolean.TRUE.equals(request.hasAutoStand()))
                .hasCabService(Boolean.TRUE.equals(request.hasCabService()))
                .hasFireSafety(Boolean.TRUE.equals(request.hasFireSafety()))
                .hasEarthquakeSafety(Boolean.TRUE.equals(request.hasEarthquakeSafety()))
                .hasEmergencyExit(Boolean.TRUE.equals(request.hasEmergencyExit()))
                .hasFirstAid(Boolean.TRUE.equals(request.hasFirstAid()))
                .hasDoctorNearby(Boolean.TRUE.equals(request.hasDoctorNearby()))
                .hospitalDistance(request.hospitalDistance())
                .policeStationDistance(request.policeStationDistance())
                .allowsPets(Boolean.TRUE.equals(request.allowsPets()))
                .petFriendlyPark(Boolean.TRUE.equals(request.petFriendlyPark()))
                .petCareService(Boolean.TRUE.equals(request.petCareService()))
                .hasCornerParking(Boolean.TRUE.equals(request.hasCornerParking()))
                .hasVisitorParking(Boolean.TRUE.equals(request.hasVisitorParking()))
                .parkingSecurity(Boolean.TRUE.equals(request.parkingSecurity()))
                .build();

        Property saved = propertyRepository.save(property);
        log.info("Created property id={}, ownerId={}", saved.getId(), owner == null ? null : owner.getId());
        return PropertyResponse.from(saved);
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public PropertyResponse updateProperty(Long id, PropertyRequest request) {
        Property property = findPropertyOrThrow(id);
        assertCanModify(property);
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
        property.setHasWesternBathroom(request.hasWesternBathroom());
        property.setHasIndianBathroom(request.hasIndianBathroom());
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
        property.setMaxRoommates(request.maxRoommates());
        property.setSharedProperty(Boolean.TRUE.equals(request.isSharedProperty()));
        property.setRentPerRoom(request.rentPerRoom());
        property.setAvailableRooms(request.availableRooms());
        property.setFurnishedStatus(request.furnishedStatus());
        property.setRoomTypes(parseRoomTypes(request.roomTypes()));
        property.setHasGym(Boolean.TRUE.equals(request.hasGym()));
        property.setHasElevator(Boolean.TRUE.equals(request.hasElevator()));
        property.setNumberOfFloors(request.numberOfFloors());
        property.setHasPlayArea(Boolean.TRUE.equals(request.hasPlayArea()));
        property.setHasParking(Boolean.TRUE.equals(request.hasParking()));
        property.setHasCarParking(Boolean.TRUE.equals(request.hasCarParking()));
        property.setParkingType(request.parkingType());
        property.setHasSecurity(Boolean.TRUE.equals(request.hasSecurity()));
        property.setHasPowerBackup(Boolean.TRUE.equals(request.hasPowerBackup()));
        property.setNearestParkDistance(request.nearestParkDistance());
        property.setNearestParkName(request.nearestParkName());
        property.setHasCommunityCourt(Boolean.TRUE.equals(request.hasCommunityCourt()));
        property.setCourtTypes(parseCourtTypes(request.courtTypes()));
        property.setDistanceToRailway(request.distanceToRailway());
        property.setDistanceToBusStop(request.distanceToBusStop());
        property.setDistanceToAirport(request.distanceToAirport());
        property.setNearWellKnownPlace(Boolean.TRUE.equals(request.nearWellKnownPlace()));
        property.setWellKnownPlaceName(request.wellKnownPlaceName());
        property.setWellKnownPlaceDistance(request.wellKnownPlaceDistance());
        property.setHasWaterSupply(Boolean.TRUE.equals(request.hasWaterSupply()));
        property.setHasElectricity(Boolean.TRUE.equals(request.hasElectricity()));
        property.setHasUps(Boolean.TRUE.equals(request.hasUps()));
        property.setHasInverter(Boolean.TRUE.equals(request.hasInverter()));
        property.setHasGasConnection(Boolean.TRUE.equals(request.hasGasConnection()));
        property.setHasInternet(Boolean.TRUE.equals(request.hasInternet()));
        property.setInternetProvider(request.internetProvider());
        property.setHasAc(Boolean.TRUE.equals(request.hasAc()));
        property.setHasHeater(Boolean.TRUE.equals(request.hasHeater()));
        property.setHasGeyser(Boolean.TRUE.equals(request.hasGeyser()));
        property.setHasWashingMachine(Boolean.TRUE.equals(request.hasWashingMachine()));
        property.setHasRefrigerator(Boolean.TRUE.equals(request.hasRefrigerator()));
        property.setHasMicrowave(Boolean.TRUE.equals(request.hasMicrowave()));
        property.setHasRo(Boolean.TRUE.equals(request.hasRo()));
        property.setHasAtmNearby(Boolean.TRUE.equals(request.hasAtmNearby()));
        property.setAtmDistance(request.atmDistance());
        property.setAtmType(request.atmType());
        property.setNearestBankName(request.nearestBankName());
        property.setBankDistance(request.bankDistance());
        property.setHasUpiAvailability(Boolean.TRUE.equals(request.hasUpiAvailability()));
        property.setHasGarden(Boolean.TRUE.equals(request.hasGarden()));
        property.setHasBalcony(Boolean.TRUE.equals(request.hasBalcony()));
        property.setHasTerrace(Boolean.TRUE.equals(request.hasTerrace()));
        property.setHasSwimmingPool(Boolean.TRUE.equals(request.hasSwimmingPool()));
        property.setHasClubhouse(Boolean.TRUE.equals(request.hasClubhouse()));
        property.setHasCommunityHall(Boolean.TRUE.equals(request.hasCommunityHall()));
        property.setHasChildrenPlayArea(Boolean.TRUE.equals(request.hasChildrenPlayArea()));
        property.setHasJoggingTrack(Boolean.TRUE.equals(request.hasJoggingTrack()));
        property.setHasYogaDeck(Boolean.TRUE.equals(request.hasYogaDeck()));
        property.setDistanceToMetro(request.distanceToMetro());
        property.setDistanceToHighway(request.distanceToHighway());
        property.setNearestHighwayName(request.nearestHighwayName());
        property.setHasBusService(Boolean.TRUE.equals(request.hasBusService()));
        property.setBusRouteNumbers(parseBusRouteNumbers(request.busRouteNumbers()));
        property.setHasAutoStand(Boolean.TRUE.equals(request.hasAutoStand()));
        property.setHasCabService(Boolean.TRUE.equals(request.hasCabService()));
        property.setHasFireSafety(Boolean.TRUE.equals(request.hasFireSafety()));
        property.setHasEarthquakeSafety(Boolean.TRUE.equals(request.hasEarthquakeSafety()));
        property.setHasEmergencyExit(Boolean.TRUE.equals(request.hasEmergencyExit()));
        property.setHasFirstAid(Boolean.TRUE.equals(request.hasFirstAid()));
        property.setHasDoctorNearby(Boolean.TRUE.equals(request.hasDoctorNearby()));
        property.setHospitalDistance(request.hospitalDistance());
        property.setPoliceStationDistance(request.policeStationDistance());
        property.setAllowsPets(Boolean.TRUE.equals(request.allowsPets()));
        property.setPetFriendlyPark(Boolean.TRUE.equals(request.petFriendlyPark()));
        property.setPetCareService(Boolean.TRUE.equals(request.petCareService()));
        property.setHasCornerParking(Boolean.TRUE.equals(request.hasCornerParking()));
        property.setHasVisitorParking(Boolean.TRUE.equals(request.hasVisitorParking()));
        property.setParkingSecurity(Boolean.TRUE.equals(request.parkingSecurity()));

        log.info("Updated property id={}", id);
        return PropertyResponse.from(property);
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public PropertyResponse updatePropertyActiveStatus(Long id, boolean active) {
        Property property = findPropertyOrThrow(id);
        assertCanModify(property);
        property.setActive(active);
        log.info("Set active={} for property id={}", active, id);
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
        assertCanModify(property);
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
            Boolean hasWesternBathroom, Boolean hasIndianBathroom,
            LocationRating locationRating, ConditionStatus conditionStatus,
            Double maxDistanceHealthcare, Double maxFireResponseTime,
            CommunityEnvironment communityEnvironment,
            Boolean hasSecurityGuard, Boolean hasGatedEntry, Boolean hasCctv,
            Boolean hasBiometricAccess, Boolean hasIntercom, Boolean femaleOnlyFloors,
            Boolean visitorLoggingPolicy,
            Double landmarkLat, Double landmarkLng, Double maxCommuteMinutes,
            Boolean isSharedProperty,
            Boolean hasGym, Boolean hasElevator, Boolean hasParking, Boolean hasSecurity,
            FurnishedStatus furnishedStatus, Boolean hasAc, Boolean hasInternet,
            Boolean hasWashingMachine, Boolean hasRefrigerator, Boolean hasSwimmingPool,
            Boolean hasGarden, Boolean hasClubhouse, Boolean allowsPets, Boolean hasPowerBackup,
            Boolean hasFireSafety, Boolean hasAtmNearby, Boolean nearWellKnownPlace,
            Pageable pageable) {

        Double maxCommuteDistanceKm = (landmarkLat != null && landmarkLng != null && maxCommuteMinutes != null)
                ? (maxCommuteMinutes / 60.0) * ASSUMED_TRANSIT_SPEED_KMH
                : null;

        Specification<Property> spec = Specification.allOf(List.of(
                PropertySpecifications.priceRange(priceRange),
                PropertySpecifications.minBedrooms(minBedrooms),
                PropertySpecifications.maxBedrooms(maxBedrooms),
                PropertySpecifications.hasPool(hasPool),
                PropertySpecifications.hasWesternBathroom(hasWesternBathroom),
                PropertySpecifications.hasIndianBathroom(hasIndianBathroom),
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
                PropertySpecifications.withinCommuteDistance(landmarkLat, landmarkLng, maxCommuteDistanceKm),
                PropertySpecifications.isSharedProperty(isSharedProperty),
                PropertySpecifications.hasGym(hasGym),
                PropertySpecifications.hasElevator(hasElevator),
                PropertySpecifications.hasParking(hasParking),
                PropertySpecifications.hasSecurity(hasSecurity),
                PropertySpecifications.furnishedStatus(furnishedStatus),
                PropertySpecifications.hasAc(hasAc),
                PropertySpecifications.hasInternet(hasInternet),
                PropertySpecifications.hasWashingMachine(hasWashingMachine),
                PropertySpecifications.hasRefrigerator(hasRefrigerator),
                PropertySpecifications.hasSwimmingPool(hasSwimmingPool),
                PropertySpecifications.hasGarden(hasGarden),
                PropertySpecifications.hasClubhouse(hasClubhouse),
                PropertySpecifications.allowsPets(allowsPets),
                PropertySpecifications.hasPowerBackup(hasPowerBackup),
                PropertySpecifications.hasFireSafety(hasFireSafety),
                PropertySpecifications.hasAtmNearby(hasAtmNearby),
                PropertySpecifications.nearWellKnownPlace(nearWellKnownPlace)));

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
            long favoriteCount = savedPropertyRepository.countByProperty_Id(p.getId());
            return PropertyResponse.from(p, photosByPropertyId.getOrDefault(p.getId(), List.of()), avgRating, reviewCount, favoriteCount);
        });
    }

    private Property findPropertyOrThrow(Long id) {
        return propertyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Property", "id", id));
    }

    private User currentUser() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", principal.getId()));
    }

    private User resolveOwnerForCreate(User current, PropertyRequest request) {
        if (current.getRole() == Role.ROLE_RENTER) {
            if (current.getRenterVerificationStatus() != RenterVerificationStatus.VERIFIED) {
                throw new AccessDeniedException("Your renter account must be verified before you can list a property");
            }
            return current;
        }
        if (current.getRole() == Role.ROLE_ADMIN) {
            if (request.ownerId() == null) {
                return null;
            }
            return userRepository.findById(request.ownerId())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.ownerId()));
        }
        throw new AccessDeniedException("You do not have permission to create a property");
    }

    private boolean isOwnerOrAdmin(Property property) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            return false;
        }
        boolean admin = principal.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));
        boolean owner = property.getOwner() != null && property.getOwner().getId().equals(principal.getId());
        return admin || owner;
    }

    private void assertCanModify(Property property) {
        if (!isOwnerOrAdmin(property)) {
            throw new AccessDeniedException("You do not have permission to modify this property");
        }
    }

    private void recordView(Property property) {
        try {
            propertyViewEventRepository.save(PropertyViewEvent.builder()
                    .property(property)
                    .viewedAt(Instant.now())
                    .build());
            int currentCount = property.getViewCount() == null ? 0 : property.getViewCount();
            property.setViewCount(currentCount + 1);
        } catch (Exception ex) {
            log.warn("Failed to record view for property id={}: {}", property.getId(), ex.getMessage());
        }
    }

    private Set<RoomType> parseRoomTypes(List<String> roomTypes) {
        if (roomTypes == null || roomTypes.isEmpty()) {
            return new HashSet<>();
        }
        Set<RoomType> parsed = new HashSet<>();
        for (String value : roomTypes) {
            try {
                parsed.add(RoomType.valueOf(value));
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("Invalid room type: " + value);
            }
        }
        return parsed;
    }

    private Set<CourtType> parseCourtTypes(List<String> courtTypes) {
        if (courtTypes == null || courtTypes.isEmpty()) {
            return new HashSet<>();
        }
        Set<CourtType> parsed = new HashSet<>();
        for (String value : courtTypes) {
            try {
                parsed.add(CourtType.valueOf(value));
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("Invalid court type: " + value);
            }
        }
        return parsed;
    }

    private Set<String> parseBusRouteNumbers(List<String> busRouteNumbers) {
        return busRouteNumbers == null ? new HashSet<>() : new HashSet<>(busRouteNumbers);
    }
}
