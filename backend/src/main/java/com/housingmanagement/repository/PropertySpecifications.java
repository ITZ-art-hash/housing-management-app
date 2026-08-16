package com.housingmanagement.repository;

import com.housingmanagement.entity.Property;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.FurnishedStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PriceRange;
import com.housingmanagement.enums.PropertyStatus;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

public final class PropertySpecifications {

    private PropertySpecifications() {
    }

    public static Specification<Property> priceRange(PriceRange range) {
        return (root, query, cb) -> {
            if (range == null) {
                return cb.conjunction();
            }
            Predicate ge = cb.ge(root.get("price"), range.getMin());
            return range.getMax() == null ? ge : cb.and(ge, cb.lt(root.get("price"), range.getMax()));
        };
    }

    public static Specification<Property> minBedrooms(Integer min) {
        return (root, query, cb) -> min == null ? cb.conjunction() : cb.ge(root.get("bedrooms"), min);
    }

    public static Specification<Property> maxBedrooms(Integer max) {
        return (root, query, cb) -> max == null ? cb.conjunction() : cb.le(root.get("bedrooms"), max);
    }

    public static Specification<Property> hasPool(Boolean hasPool) {
        return (root, query, cb) -> hasPool == null ? cb.conjunction() : cb.equal(root.get("hasPool"), hasPool);
    }

    public static Specification<Property> hasWesternBathroom(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasWesternBathroom"), value);
    }

    public static Specification<Property> hasIndianBathroom(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasIndianBathroom"), value);
    }

    public static Specification<Property> locationRating(LocationRating rating) {
        return (root, query, cb) -> rating == null ? cb.conjunction() : cb.equal(root.get("locationRating"), rating);
    }

    public static Specification<Property> conditionStatus(ConditionStatus status) {
        return (root, query, cb) -> status == null ? cb.conjunction() : cb.equal(root.get("conditionStatus"), status);
    }

    public static Specification<Property> maxDistanceHealthcare(Double max) {
        return (root, query, cb) -> max == null ? cb.conjunction() : cb.le(root.get("distanceToHealthcare"), max);
    }

    public static Specification<Property> maxFireResponseTime(Double max) {
        return (root, query, cb) -> max == null ? cb.conjunction() : cb.le(root.get("fireDepartmentResponseTime"), max);
    }

    public static Specification<Property> communityEnvironment(CommunityEnvironment env) {
        return (root, query, cb) -> env == null ? cb.conjunction() : cb.equal(root.get("communityEnvironment"), env);
    }

    public static Specification<Property> hasSecurityGuard(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasSecurityGuard"), value);
    }

    public static Specification<Property> hasGatedEntry(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasGatedEntry"), value);
    }

    public static Specification<Property> hasCctv(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasCctv"), value);
    }

    public static Specification<Property> hasBiometricAccess(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasBiometricAccess"), value);
    }

    public static Specification<Property> hasIntercom(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasIntercom"), value);
    }

    public static Specification<Property> femaleOnlyFloors(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("femaleOnlyFloors"), value);
    }

    public static Specification<Property> visitorLoggingPolicy(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("visitorLoggingPolicy"), value);
    }

    public static Specification<Property> isSharedProperty(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("sharedProperty"), value);
    }

    public static Specification<Property> ownedBy(Long ownerId) {
        return (root, query, cb) -> ownerId == null ? cb.conjunction() : cb.equal(root.get("owner").get("id"), ownerId);
    }

    public static Specification<Property> hasStatus(PropertyStatus status) {
        return (root, query, cb) -> status == null ? cb.conjunction() : cb.equal(root.get("status"), status);
    }

    public static Specification<Property> isActive(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("active"), value);
    }

    public static Specification<Property> hasGym(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasGym"), value);
    }

    public static Specification<Property> hasElevator(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasElevator"), value);
    }

    public static Specification<Property> hasParking(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasParking"), value);
    }

    public static Specification<Property> hasSecurity(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasSecurity"), value);
    }

    public static Specification<Property> furnishedStatus(FurnishedStatus value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("furnishedStatus"), value);
    }

    public static Specification<Property> hasAc(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasAc"), value);
    }

    public static Specification<Property> hasInternet(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasInternet"), value);
    }

    public static Specification<Property> hasWashingMachine(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasWashingMachine"), value);
    }

    public static Specification<Property> hasRefrigerator(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasRefrigerator"), value);
    }

    public static Specification<Property> hasSwimmingPool(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasSwimmingPool"), value);
    }

    public static Specification<Property> hasGarden(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasGarden"), value);
    }

    public static Specification<Property> hasClubhouse(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasClubhouse"), value);
    }

    public static Specification<Property> allowsPets(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("allowsPets"), value);
    }

    public static Specification<Property> hasPowerBackup(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasPowerBackup"), value);
    }

    public static Specification<Property> hasFireSafety(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasFireSafety"), value);
    }

    public static Specification<Property> hasAtmNearby(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("hasAtmNearby"), value);
    }

    public static Specification<Property> nearWellKnownPlace(Boolean value) {
        return (root, query, cb) -> value == null ? cb.conjunction() : cb.equal(root.get("nearWellKnownPlace"), value);
    }

    public static Specification<Property> titleOrCityContains(String value) {
        return (root, query, cb) -> {
            if (value == null || value.isBlank()) {
                return cb.conjunction();
            }
            String pattern = "%" + value.toLowerCase() + "%";
            return cb.or(
                    cb.like(cb.lower(root.get("title")), pattern),
                    cb.like(cb.lower(root.get("city")), pattern));
        };
    }

    /**
     * Filters to properties within {@code maxDistanceKm} straight-line (great-circle) distance
     * of a landmark, computed in-database via the Haversine formula using Postgres's built-in
     * trig functions. This is a straight-line estimate, not a real transit-routing distance —
     * there's no external routing API/key wired into this project (that would need a paid
     * service like Google Distance Matrix). Properties without coordinates set are excluded,
     * since they can't be measured.
     */
    public static Specification<Property> withinCommuteDistance(Double landmarkLat, Double landmarkLng, Double maxDistanceKm) {
        return (root, query, cb) -> {
            if (landmarkLat == null || landmarkLng == null || maxDistanceKm == null) {
                return cb.conjunction();
            }

            Predicate hasCoordinates = cb.and(cb.isNotNull(root.get("latitude")), cb.isNotNull(root.get("longitude")));

            Expression<Double> lat1Rad = cb.function("radians", Double.class, cb.literal(landmarkLat));
            Expression<Double> lat2Rad = cb.function("radians", Double.class, root.<Double>get("latitude"));
            Expression<Double> lng1Rad = cb.function("radians", Double.class, cb.literal(landmarkLng));
            Expression<Double> lng2Rad = cb.function("radians", Double.class, root.<Double>get("longitude"));

            Expression<Double> sinProduct = cb.prod(
                    cb.function("sin", Double.class, lat1Rad),
                    cb.function("sin", Double.class, lat2Rad));
            Expression<Double> cosProduct = cb.prod(
                    cb.prod(
                            cb.function("cos", Double.class, lat1Rad),
                            cb.function("cos", Double.class, lat2Rad)),
                    cb.function("cos", Double.class, cb.diff(lng2Rad, lng1Rad)));
            Expression<Double> angleCos = cb.sum(sinProduct, cosProduct);

            // Clamp to [-1, 1] — floating-point rounding can push the value just past 1 when the
            // landmark and property coincide, which would otherwise make acos() return NaN.
            Expression<Double> clamped = cb.function("greatest", Double.class,
                    cb.literal(-1.0),
                    cb.function("least", Double.class, cb.literal(1.0), angleCos));

            Expression<Double> distanceKm = cb.prod(6371.0, cb.function("acos", Double.class, clamped));

            return cb.and(hasCoordinates, cb.le(distanceKm, maxDistanceKm));
        };
    }
}
