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

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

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

        // The scoring engine itself only ever compares two profiles at a time — there's no
        // "group" concept to score against. Accounting for roommatesNeeded is done here instead,
        // by flagging as many top-ranked candidates as the tenant needs so the UI can highlight
        // enough of them to fill every open spot, rather than just the single best match.
        int neededCount = self.getRoommatesNeeded() == null ? 1 : Math.max(1, self.getRoommatesNeeded());

        List<ScoredCandidate> scored = candidates.stream()
                .map(candidate -> {
                    Map<String, Integer> breakdown = RoommateScoringEngine.scoreBreakdown(self, candidate);
                    return new ScoredCandidate(candidate, breakdown, RoommateScoringEngine.totalScore(breakdown));
                })
                .sorted((a, b) -> Integer.compare(b.score, a.score))
                .toList();

        List<RoommateMatchResponse> ranked = new ArrayList<>(scored.size());
        for (int i = 0; i < scored.size(); i++) {
            ScoredCandidate candidate = scored.get(i);
            ranked.add(RoommateMatchResponse.of(candidate.profile(), candidate.score(), candidate.breakdown(), i < neededCount));
        }
        return ranked;
    }

    private record ScoredCandidate(TenantProfile profile, Map<String, Integer> breakdown, int score) {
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
