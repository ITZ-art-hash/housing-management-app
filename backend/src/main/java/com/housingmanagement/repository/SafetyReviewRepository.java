package com.housingmanagement.repository;

import com.housingmanagement.entity.SafetyReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SafetyReviewRepository extends JpaRepository<SafetyReview, Long> {

    List<SafetyReview> findByPropertyIdOrderByCreatedDateDesc(Long propertyId);

    Optional<SafetyReview> findByPropertyIdAndUserId(Long propertyId, Long userId);

    @Query("SELECT sr.property.id AS propertyId, AVG(sr.rating) AS avgRating, COUNT(sr) AS reviewCount " +
            "FROM SafetyReview sr WHERE sr.property.id IN :propertyIds GROUP BY sr.property.id")
    List<PropertySafetyAggregate> aggregateByPropertyIds(@Param("propertyIds") List<Long> propertyIds);

    interface PropertySafetyAggregate {
        Long getPropertyId();
        Double getAvgRating();
        Long getReviewCount();
    }
}
