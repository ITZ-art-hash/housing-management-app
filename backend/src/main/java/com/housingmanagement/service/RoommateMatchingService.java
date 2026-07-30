package com.housingmanagement.service;

import com.housingmanagement.dto.response.RoommateMatchResponse;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.exception.BadRequestException;
import com.housingmanagement.exception.ResourceNotFoundException;
import com.housingmanagement.repository.TenantProfileRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class RoommateMatchingService {

    private final TenantProfileRepository tenantProfileRepository;

    @Transactional(readOnly = true)
    public List<RoommateMatchResponse> getRoommateMatches(Long tenantId) {
        TenantProfile self = tenantProfileRepository.findById(tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("TenantProfile", "id", tenantId));

        assertSelfOrAdmin(self);

        if (!self.isSeekingRoommate()) {
            throw new BadRequestException("Enable 'seeking a roommate' in your tenant profile first");
        }

        List<TenantProfile> candidates = tenantProfileRepository.findBySeekingRoommateTrueAndIdNot(tenantId);

        return candidates.stream()
                .map(candidate -> {
                    Map<String, Integer> breakdown = RoommateScoringEngine.scoreBreakdown(self, candidate);
                    int score = RoommateScoringEngine.totalScore(breakdown);
                    return RoommateMatchResponse.of(candidate, score, breakdown);
                })
                .sorted((a, b) -> Integer.compare(b.matchScore(), a.matchScore()))
                .collect(Collectors.toList());
    }

    private void assertSelfOrAdmin(TenantProfile tenant) {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();

        boolean isAdmin = principal.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));

        if (!isAdmin && !tenant.getUser().getId().equals(principal.getId())) {
            throw new BadRequestException("You cannot view roommate matches for another tenant's profile");
        }
    }
}
