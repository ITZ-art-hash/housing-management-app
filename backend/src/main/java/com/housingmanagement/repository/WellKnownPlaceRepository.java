package com.housingmanagement.repository;

import com.housingmanagement.entity.WellKnownPlace;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WellKnownPlaceRepository extends JpaRepository<WellKnownPlace, Long> {

    Page<WellKnownPlace> findByActiveTrue(Pageable pageable);

    List<WellKnownPlace> findByActiveTrueAndNameContainingIgnoreCase(String name);

    /**
     * Straight-line (great-circle) distance via the Haversine formula, computed in-database
     * using Postgres's built-in trig functions — the same approach used for property commute-
     * distance search in {@code PropertySpecifications}. Places without coordinates are excluded.
     */
    @Query(value = "SELECT * FROM well_known_places p "
            + "WHERE p.is_active = true AND p.latitude IS NOT NULL AND p.longitude IS NOT NULL "
            + "AND (6371 * acos(least(1.0, greatest(-1.0, "
            + "     sin(radians(:latitude)) * sin(radians(p.latitude)) "
            + "     + cos(radians(:latitude)) * cos(radians(p.latitude)) * cos(radians(p.longitude - :longitude)))))) "
            + "     <= :radiusKm "
            + "ORDER BY p.id",
            nativeQuery = true)
    List<WellKnownPlace> findNearby(
            @Param("latitude") Double latitude, @Param("longitude") Double longitude, @Param("radiusKm") Double radiusKm);
}
