package com.housingmanagement.repository;

import com.housingmanagement.entity.SavedProperty;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SavedPropertyRepository extends JpaRepository<SavedProperty, Long> {

    boolean existsByTenant_IdAndProperty_Id(Long tenantId, Long propertyId);

    Optional<SavedProperty> findByTenant_IdAndProperty_Id(Long tenantId, Long propertyId);

    Page<SavedProperty> findByTenant_Id(Long tenantId, Pageable pageable);

    long countByProperty_Id(Long propertyId);
}
