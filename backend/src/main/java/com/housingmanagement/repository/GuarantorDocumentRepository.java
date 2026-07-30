package com.housingmanagement.repository;

import com.housingmanagement.entity.GuarantorDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GuarantorDocumentRepository extends JpaRepository<GuarantorDocument, Long> {

    List<GuarantorDocument> findByTenantProfileIdOrderByCreatedDateDesc(Long tenantProfileId);

    Optional<GuarantorDocument> findByIdAndTenantProfileId(Long id, Long tenantProfileId);

    boolean existsByTenantProfileId(Long tenantProfileId);

    @Query("SELECT DISTINCT gd.tenantProfile.id FROM GuarantorDocument gd WHERE gd.tenantProfile.id IN :tenantProfileIds")
    List<Long> findTenantProfileIdsWithDocuments(@Param("tenantProfileIds") List<Long> tenantProfileIds);
}
