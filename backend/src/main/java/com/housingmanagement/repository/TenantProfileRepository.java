package com.housingmanagement.repository;

import com.housingmanagement.entity.TenantProfile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TenantProfileRepository extends JpaRepository<TenantProfile, Long> {

    Optional<TenantProfile> findByUserId(Long userId);

    @EntityGraph(attributePaths = "user")
    @Override
    Page<TenantProfile> findAll(Pageable pageable);

    @EntityGraph(attributePaths = "user")
    List<TenantProfile> findBySeekingRoommateTrueAndIdNot(Long id);
}
