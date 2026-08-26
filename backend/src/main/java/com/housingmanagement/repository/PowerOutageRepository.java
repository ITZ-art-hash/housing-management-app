package com.housingmanagement.repository;

import com.housingmanagement.entity.PowerOutage;
import com.housingmanagement.enums.OutageStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface PowerOutageRepository extends JpaRepository<PowerOutage, Long> {

    Page<PowerOutage> findByProperty_IdOrderByStartedAtDesc(Long propertyId, Pageable pageable);

    Optional<PowerOutage> findFirstByProperty_IdAndStatus(Long propertyId, OutageStatus status);

    List<PowerOutage> findByProperty_IdAndStartedAtBetweenOrderByStartedAtDesc(
            Long propertyId, Instant from, Instant to);
}
