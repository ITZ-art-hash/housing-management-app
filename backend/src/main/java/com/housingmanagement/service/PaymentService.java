package com.housingmanagement.service;

import com.housingmanagement.dto.request.InitiateGoLiveRequest;
import com.housingmanagement.dto.response.GoLiveResponse;
import com.housingmanagement.dto.response.PaymentResponse;
import com.housingmanagement.entity.Payment;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.PaymentMethod;
import com.housingmanagement.enums.Role;
import com.housingmanagement.enums.PaymentStatus;
import com.housingmanagement.enums.PaymentType;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.PaymentRepository;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Simulated/mocked payment flow — there is no real payment gateway integration in this project
 * (no Razorpay/Stripe/etc. credentials exist). Every "payment" here always succeeds instantly.
 * This models the DATA and STATE FLOW a real integration would later plug into (a Payment row,
 * a status, a transaction id) — it does NOT move real money.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    // Free-tier threshold: a renter may have this many currently-active properties without
    // paying. The next one (the 4th+) requires a successful LISTING_FEE payment first.
    private static final int FREE_ACTIVE_PROPERTY_LIMIT = 3;

    // Fixed simulated listing-fee amount — there's no real pricing/billing system wired in.
    private static final BigDecimal LISTING_FEE_AMOUNT = new BigDecimal("499.00");

    private final PaymentRepository paymentRepository;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    /**
     * True once the renter already has {@link #FREE_ACTIVE_PROPERTY_LIMIT} or more active
     * properties — meaning activating one more requires a successful payment. Already-active
     * properties from before this feature existed are grandfathered in (they just count towards
     * the limit like any other active property; they were never retroactively deactivated).
     */
    @Transactional(readOnly = true)
    public boolean requiresPayment(Long renterId) {
        return propertyRepository.countByOwner_IdAndActiveTrue(renterId) >= FREE_ACTIVE_PROPERTY_LIMIT;
    }

    @Transactional
    public GoLiveResponse goLive(Long propertyId, InitiateGoLiveRequest request) {
        Property property = propertyRepository.findById(propertyId)
                .orElseThrow(() -> new ResourceNotFoundException("Property", "id", propertyId));
        User current = currentUser();
        assertOwner(property, current);

        if (property.isActive()) {
            return new GoLiveResponse(property.getId(), false, null, true);
        }

        if (!requiresPayment(current.getId())) {
            property.setActive(true);
            log.info("Activated property id={} for renter id={} (free tier)", propertyId, current.getId());
            return new GoLiveResponse(property.getId(), false, null, true);
        }

        if (request.paymentMethod() == null || request.paymentMethod().isBlank()) {
            throw new BadRequestException("paymentMethod is required to activate this listing");
        }
        PaymentMethod paymentMethod = parsePaymentMethod(request.paymentMethod());

        Payment payment = Payment.builder()
                .renter(current)
                .property(property)
                .amount(LISTING_FEE_AMOUNT)
                .paymentType(PaymentType.LISTING_FEE)
                .paymentMethod(paymentMethod)
                .paymentStatus(PaymentStatus.SUCCESS) // simulated gateway — always succeeds
                .transactionId(UUID.randomUUID().toString())
                .build();
        Payment saved = paymentRepository.save(payment);

        property.setActive(true);
        log.info("Activated property id={} for renter id={} after payment id={}", propertyId, current.getId(), saved.getId());

        return new GoLiveResponse(property.getId(), true, PaymentResponse.from(saved), true);
    }

    private PaymentMethod parsePaymentMethod(String value) {
        try {
            return PaymentMethod.valueOf(value);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid payment method: " + value);
        }
    }

    // Admins have unrestricted access to every property, same as PropertyService's
    // isOwnerOrAdmin/assertCanModify — go-live is no exception.
    private void assertOwner(Property property, User current) {
        if (current.getRole() == Role.ROLE_ADMIN) {
            return;
        }
        if (property.getOwner() == null || !property.getOwner().getId().equals(current.getId())) {
            throw new AccessDeniedException("You do not have permission to activate this property");
        }
    }

    private User currentUser() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", principal.getId()));
    }
}
