package com.housingmanagement.repository;

import com.housingmanagement.entity.Inquiry;
import com.housingmanagement.enums.InquiryStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface InquiryRepository extends JpaRepository<Inquiry, Long> {

    Page<Inquiry> findByTenant_IdOrderByCreatedDateDesc(Long tenantId, Pageable pageable);

    Page<Inquiry> findByProperty_Owner_IdOrderByCreatedDateDesc(Long ownerId, Pageable pageable);

    Page<Inquiry> findByProperty_Owner_IdAndPropertyIdOrderByCreatedDateDesc(Long ownerId, Long propertyId, Pageable pageable);

    Page<Inquiry> findByProperty_Owner_IdAndStatusOrderByCreatedDateDesc(Long ownerId, InquiryStatus status, Pageable pageable);

    Page<Inquiry> findByProperty_Owner_IdAndPropertyIdAndStatusOrderByCreatedDateDesc(
            Long ownerId, Long propertyId, InquiryStatus status, Pageable pageable);

    Optional<Inquiry> findByIdAndProperty_Owner_Id(Long id, Long ownerId);

    long countByProperty_Owner_IdAndCreatedDateAfter(Long ownerId, LocalDateTime after);

    long countByProperty_Owner_IdAndCreatedDateAfterAndStatus(Long ownerId, LocalDateTime after, InquiryStatus status);

    List<Inquiry> findByProperty_Owner_IdAndCreatedDateAfter(Long ownerId, LocalDateTime after);

    @Query("SELECT i.property.id, i.property.title, COUNT(i) FROM Inquiry i "
            + "WHERE i.property.owner.id = :ownerId AND i.createdDate >= :after "
            + "GROUP BY i.property.id, i.property.title ORDER BY COUNT(i) DESC")
    List<Object[]> countByPropertyForOwnerSince(@Param("ownerId") Long ownerId, @Param("after") LocalDateTime after);
}
