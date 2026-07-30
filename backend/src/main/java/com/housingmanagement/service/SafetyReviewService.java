package com.housingmanagement.service;

import com.housingmanagement.dto.request.SafetyReviewRequest;
import com.housingmanagement.dto.response.SafetyReviewResponse;
import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.SafetyReview;
import com.housingmanagement.entity.User;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.SafetyReviewRepository;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class SafetyReviewService {

    private final SafetyReviewRepository safetyReviewRepository;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<SafetyReviewResponse> listReviews(Long propertyId) {
        assertPropertyExists(propertyId);
        return safetyReviewRepository.findByPropertyIdOrderByCreatedDateDesc(propertyId).stream()
                .map(SafetyReviewResponse::from)
                .toList();
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public SafetyReviewResponse addReview(Long propertyId, SafetyReviewRequest request) {
        Property property = propertyRepository.findById(propertyId)
                .orElseThrow(() -> new ResourceNotFoundException("Property", "id", propertyId));
        Long userId = currentUserId();

        SafetyReview review = safetyReviewRepository.findByPropertyIdAndUserId(propertyId, userId)
                .orElseGet(() -> {
                    User user = userRepository.findById(userId)
                            .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
                    SafetyReview created = new SafetyReview();
                    created.setProperty(property);
                    created.setUser(user);
                    return created;
                });

        review.setRating(request.rating());
        review.setComment(request.comment());

        SafetyReview saved = safetyReviewRepository.save(review);
        log.info("Saved safety review id={} for propertyId={} by userId={}", saved.getId(), propertyId, userId);
        return SafetyReviewResponse.from(saved);
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public void deleteReview(Long propertyId, Long reviewId) {
        SafetyReview review = safetyReviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("SafetyReview", "id", reviewId));
        if (!review.getProperty().getId().equals(propertyId)) {
            throw new ResourceNotFoundException("SafetyReview", "id", reviewId);
        }

        UserPrincipal principal = currentPrincipal();
        boolean isAdmin = principal.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));
        if (!isAdmin && !review.getUser().getId().equals(principal.getId())) {
            throw new BadRequestException("You cannot delete another tenant's safety review");
        }

        review.setDeleted(true);
        log.info("Deleted safety review id={} for propertyId={}", reviewId, propertyId);
    }

    private void assertPropertyExists(Long propertyId) {
        if (!propertyRepository.existsById(propertyId)) {
            throw new ResourceNotFoundException("Property", "id", propertyId);
        }
    }

    private Long currentUserId() {
        return currentPrincipal().getId();
    }

    private UserPrincipal currentPrincipal() {
        return (UserPrincipal) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }
}
