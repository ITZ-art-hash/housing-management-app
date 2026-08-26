package com.housingmanagement.repository;

import com.housingmanagement.entity.PropertyViewEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface PropertyViewEventRepository extends JpaRepository<PropertyViewEvent, Long> {

    long countByProperty_Owner_IdAndViewedAtAfter(Long ownerId, Instant after);

    List<PropertyViewEvent> findByProperty_Owner_IdAndViewedAtAfter(Long ownerId, Instant after);
}
