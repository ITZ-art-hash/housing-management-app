package com.housingmanagement.repository;

import com.housingmanagement.entity.Property;
import com.housingmanagement.enums.PropertyStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PropertyRepository extends JpaRepository<Property, Long>, JpaSpecificationExecutor<Property> {

    List<Property> findAllByStatus(PropertyStatus status);

    boolean existsByTitle(String title);

    long countByStatus(PropertyStatus status);

    long countByOwner_Id(Long ownerId);

    long countByOwner_IdAndStatus(Long ownerId, PropertyStatus status);

    long countByOwner_IdAndActiveTrue(Long ownerId);

    List<Property> findTop5ByOrderByCreatedDateDesc();

    List<Property> findTop5ByUnderRenovationTrueOrderByLastModifiedDateDesc();

    @Query("SELECT p.bedrooms, p.status, COUNT(p) FROM Property p GROUP BY p.bedrooms, p.status ORDER BY p.bedrooms")
    List<Object[]> countByBedroomsAndStatus();

    @Query("SELECT p.conditionStatus, AVG(p.price), COUNT(p) FROM Property p GROUP BY p.conditionStatus")
    List<Object[]> avgPriceByConditionStatus();
}
