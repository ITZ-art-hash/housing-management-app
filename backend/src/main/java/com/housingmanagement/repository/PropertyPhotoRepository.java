package com.housingmanagement.repository;

import com.housingmanagement.entity.PropertyPhoto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PropertyPhotoRepository extends JpaRepository<PropertyPhoto, Long> {

    List<PropertyPhoto> findByPropertyIdOrderBySortOrderAscIdAsc(Long propertyId);

    List<PropertyPhoto> findByPropertyIdInOrderBySortOrderAscIdAsc(List<Long> propertyIds);

    long countByPropertyId(Long propertyId);

    Optional<PropertyPhoto> findByIdAndPropertyId(Long id, Long propertyId);
}
