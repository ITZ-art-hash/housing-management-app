package com.housingmanagement.repository;

import com.housingmanagement.entity.Payment;
import com.housingmanagement.enums.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Page<Payment> findByRenter_IdOrderByCreatedDateDesc(Long renterId, Pageable pageable);

    Page<Payment> findByProperty_IdOrderByCreatedDateDesc(Long propertyId, Pageable pageable);

    long countByRenter_IdAndPaymentStatus(Long renterId, PaymentStatus paymentStatus);
}
