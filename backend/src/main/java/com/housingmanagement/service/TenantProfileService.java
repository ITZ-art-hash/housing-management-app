package com.housingmanagement.service;

import com.housingmanagement.dto.request.TenantProfileRequest;
import com.housingmanagement.dto.request.UpdateTenantVerificationRequest;
import com.housingmanagement.dto.response.PagedResponse;
import com.housingmanagement.dto.response.TenantProfileAdminResponse;
import com.housingmanagement.dto.response.TenantProfileResponse;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.entity.User;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.GuarantorDocumentRepository;
import com.housingmanagement.repository.TenantProfileRepository;
import com.housingmanagement.repository.UserRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class TenantProfileService {

    private final TenantProfileRepository tenantProfileRepository;
    private final UserRepository userRepository;
    private final GuarantorDocumentRepository guarantorDocumentRepository;

    @Transactional(readOnly = true)
    public TenantProfileResponse getMyTenantProfile() {
        Long userId = currentUserId();
        TenantProfile profile = tenantProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("TenantProfile", "userId", userId));
        return TenantProfileResponse.from(profile, guarantorDocumentRepository.existsByTenantProfileId(profile.getId()));
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public TenantProfileResponse saveMyTenantProfile(TenantProfileRequest request) {
        Long userId = currentUserId();
        TenantProfile profile = tenantProfileRepository.findByUserId(userId).orElseGet(() -> {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
            TenantProfile created = new TenantProfile();
            created.setUser(user);
            return created;
        });

        profile.setPhone(request.phone());
        profile.setEmail(request.email());
        profile.setBudget(request.budget());
        profile.setPreferredBedroomsMin(request.preferredBedroomsMin());
        profile.setPreferredBedroomsMax(request.preferredBedroomsMax());
        profile.setPrefersPool(request.prefersPool());
        profile.setPreferredLocationRating(request.preferredLocationRating());
        profile.setPreferredCommunityEnvironment(request.preferredCommunityEnvironment());
        profile.setPreferredSocialEnvironment(request.preferredSocialEnvironment());
        profile.setMaxDistanceHealthcare(request.maxDistanceHealthcare());
        profile.setMaxDistanceEducation(request.maxDistanceEducation());
        profile.setMaxDistanceRoads(request.maxDistanceRoads());
        profile.setSeekingRoommate(request.seekingRoommate());
        profile.setCleanlinessLevel(request.cleanlinessLevel());
        profile.setSleepSchedule(request.sleepSchedule());
        profile.setSmokingPreference(request.smokingPreference());
        profile.setPetsPreference(request.petsPreference());
        profile.setPreferredRoommateGender(request.preferredRoommateGender());
        profile.setDietaryPreference(request.dietaryPreference());
        profile.setPreferredRoommateAgeMin(request.preferredRoommateAgeMin());
        profile.setPreferredRoommateAgeMax(request.preferredRoommateAgeMax());
        profile.setDrinkingPreference(request.drinkingPreference());
        profile.setWorkSchedule(request.workSchedule());
        profile.setGuestPolicy(request.guestPolicy());
        profile.setHouseSocialVibe(request.houseSocialVibe());
        profile.setRoommatesNeeded(request.roommatesNeeded());
        profile.setApplyPreferencesToAllSpots(request.applyPreferencesToAllSpots());
        profile.setRoomArrangement(request.roomArrangement());
        profile.setPersonalityOpenness(request.personalityOpenness());
        profile.setPersonalityConscientiousness(request.personalityConscientiousness());
        profile.setPersonalityExtraversion(request.personalityExtraversion());
        profile.setPersonalityAgreeableness(request.personalityAgreeableness());
        profile.setPersonalityNeuroticism(request.personalityNeuroticism());
        profile.setMoveInDate(request.moveInDate());

        TenantProfile saved = tenantProfileRepository.save(profile);
        log.info("Saved tenant profile id={} for userId={}", saved.getId(), userId);
        return TenantProfileResponse.from(saved, guarantorDocumentRepository.existsByTenantProfileId(saved.getId()));
    }

    @Transactional(readOnly = true)
    public PagedResponse<TenantProfileAdminResponse> getAllTenantProfiles(Pageable pageable) {
        log.debug("Fetching tenant profiles page {} (size {})", pageable.getPageNumber(), pageable.getPageSize());
        Page<TenantProfile> page = tenantProfileRepository.findAll(pageable);
        List<Long> ids = page.getContent().stream().map(TenantProfile::getId).toList();
        Set<Long> withDocuments = ids.isEmpty()
                ? Set.of()
                : Set.copyOf(guarantorDocumentRepository.findTenantProfileIdsWithDocuments(ids));
        return PagedResponse.from(page.map(p -> TenantProfileAdminResponse.from(p, withDocuments.contains(p.getId()))));
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public TenantProfileAdminResponse updateTenantProfile(Long id, TenantProfileRequest request) {
        TenantProfile profile = tenantProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("TenantProfile", "id", id));

        profile.setPhone(request.phone());
        profile.setEmail(request.email());
        profile.setBudget(request.budget());
        profile.setPreferredBedroomsMin(request.preferredBedroomsMin());
        profile.setPreferredBedroomsMax(request.preferredBedroomsMax());
        profile.setPrefersPool(request.prefersPool());
        profile.setPreferredLocationRating(request.preferredLocationRating());
        profile.setPreferredCommunityEnvironment(request.preferredCommunityEnvironment());
        profile.setPreferredSocialEnvironment(request.preferredSocialEnvironment());
        profile.setMaxDistanceHealthcare(request.maxDistanceHealthcare());
        profile.setMaxDistanceEducation(request.maxDistanceEducation());
        profile.setMaxDistanceRoads(request.maxDistanceRoads());
        profile.setSeekingRoommate(request.seekingRoommate());
        profile.setCleanlinessLevel(request.cleanlinessLevel());
        profile.setSleepSchedule(request.sleepSchedule());
        profile.setSmokingPreference(request.smokingPreference());
        profile.setPetsPreference(request.petsPreference());
        profile.setPreferredRoommateGender(request.preferredRoommateGender());
        profile.setDietaryPreference(request.dietaryPreference());
        profile.setPreferredRoommateAgeMin(request.preferredRoommateAgeMin());
        profile.setPreferredRoommateAgeMax(request.preferredRoommateAgeMax());
        profile.setDrinkingPreference(request.drinkingPreference());
        profile.setWorkSchedule(request.workSchedule());
        profile.setGuestPolicy(request.guestPolicy());
        profile.setHouseSocialVibe(request.houseSocialVibe());
        profile.setRoommatesNeeded(request.roommatesNeeded());
        profile.setApplyPreferencesToAllSpots(request.applyPreferencesToAllSpots());
        profile.setRoomArrangement(request.roomArrangement());
        profile.setPersonalityOpenness(request.personalityOpenness());
        profile.setPersonalityConscientiousness(request.personalityConscientiousness());
        profile.setPersonalityExtraversion(request.personalityExtraversion());
        profile.setPersonalityAgreeableness(request.personalityAgreeableness());
        profile.setPersonalityNeuroticism(request.personalityNeuroticism());
        profile.setMoveInDate(request.moveInDate());

        TenantProfile saved = tenantProfileRepository.save(profile);
        log.info("Admin updated tenant profile id={}", id);
        return TenantProfileAdminResponse.from(saved, guarantorDocumentRepository.existsByTenantProfileId(saved.getId()));
    }

    @Transactional
    public TenantProfileAdminResponse updateTenantVerification(Long id, UpdateTenantVerificationRequest request) {
        TenantProfile profile = tenantProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("TenantProfile", "id", id));

        profile.setIdentityVerified(request.identityVerified());
        profile.setIncomeVerified(request.incomeVerified());
        profile.setPastLandlordReferenceVerified(request.pastLandlordReferenceVerified());

        TenantProfile saved = tenantProfileRepository.save(profile);
        log.info("Admin updated verification for tenant profile id={}: identity={}, income={}, landlordRef={}",
                id, request.identityVerified(), request.incomeVerified(), request.pastLandlordReferenceVerified());
        return TenantProfileAdminResponse.from(saved, guarantorDocumentRepository.existsByTenantProfileId(saved.getId()));
    }

    @CacheEvict(value = "dashboardAggregate", allEntries = true)
    @Transactional
    public void deleteTenantProfile(Long id) {
        TenantProfile profile = tenantProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("TenantProfile", "id", id));
        profile.setDeleted(true);
        log.info("Admin deleted tenant profile id={}", id);
    }

    private Long currentUserId() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return principal.getId();
    }
}
