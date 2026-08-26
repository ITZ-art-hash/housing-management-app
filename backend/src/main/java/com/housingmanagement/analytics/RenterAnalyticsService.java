package com.housingmanagement.analytics;

import com.housingmanagement.entity.Inquiry;
import com.housingmanagement.entity.PropertyViewEvent;
import com.housingmanagement.enums.InquiryStatus;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.repository.InquiryRepository;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.PropertyViewEventRepository;
import com.housingmanagement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class RenterAnalyticsService {

    private final PropertyRepository propertyRepository;
    private final PropertyViewEventRepository propertyViewEventRepository;
    private final InquiryRepository inquiryRepository;

    @Transactional(readOnly = true)
    public RenterOverviewResponse getOverview(int rangeDays) {
        Long ownerId = currentUserId();
        Instant viewsCutoff = Instant.now().minus(java.time.Duration.ofDays(rangeDays));
        LocalDateTime inquiriesCutoff = LocalDateTime.now().minusDays(rangeDays);

        long totalViews = propertyViewEventRepository.countByProperty_Owner_IdAndViewedAtAfter(ownerId, viewsCutoff);
        long totalInquiries = inquiryRepository.countByProperty_Owner_IdAndCreatedDateAfter(ownerId, inquiriesCutoff);
        long respondedInquiries = inquiryRepository.countByProperty_Owner_IdAndCreatedDateAfterAndStatus(
                ownerId, inquiriesCutoff, InquiryStatus.RESPONDED);

        long totalProperties = propertyRepository.countByOwner_Id(ownerId);
        long rentedProperties = propertyRepository.countByOwner_IdAndStatus(ownerId, PropertyStatus.RENTED);

        double responseRatePercent = percentage(respondedInquiries, totalInquiries);
        double conversionRatePercent = percentage(rentedProperties, totalProperties);

        return new RenterOverviewResponse(totalViews, totalInquiries, responseRatePercent, conversionRatePercent);
    }

    @Transactional(readOnly = true)
    public List<ViewsTimeseriesPointResponse> getViewsTimeseries(int rangeDays) {
        Long ownerId = currentUserId();
        Instant cutoff = Instant.now().minus(java.time.Duration.ofDays(rangeDays));
        List<PropertyViewEvent> events = propertyViewEventRepository.findByProperty_Owner_IdAndViewedAtAfter(ownerId, cutoff);

        Map<LocalDate, Long> byDay = events.stream()
                .collect(Collectors.groupingBy(
                        e -> LocalDate.ofInstant(e.getViewedAt(), ZoneOffset.UTC),
                        Collectors.counting()));

        return byDay.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(entry -> new ViewsTimeseriesPointResponse(entry.getKey().toString(), entry.getValue()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InquiriesTimeseriesPointResponse> getInquiriesTimeseries(int rangeDays) {
        Long ownerId = currentUserId();
        LocalDateTime cutoff = LocalDateTime.now().minusDays(rangeDays);
        List<Inquiry> inquiries = inquiryRepository.findByProperty_Owner_IdAndCreatedDateAfter(ownerId, cutoff);

        Map<LocalDate, Long> byDay = inquiries.stream()
                .collect(Collectors.groupingBy(
                        i -> i.getCreatedDate().toLocalDate(),
                        Collectors.counting()));

        return byDay.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(entry -> new InquiriesTimeseriesPointResponse(entry.getKey().toString(), entry.getValue()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InquiriesByPropertyResponse> getInquiriesByProperty(int rangeDays) {
        Long ownerId = currentUserId();
        LocalDateTime cutoff = LocalDateTime.now().minusDays(rangeDays);
        return inquiryRepository.countByPropertyForOwnerSince(ownerId, cutoff).stream()
                .map(row -> new InquiriesByPropertyResponse((Long) row[0], (String) row[1], (Long) row[2]))
                .sorted(Comparator.comparingLong(InquiriesByPropertyResponse::inquiryCount).reversed())
                .toList();
    }

    private double percentage(long part, long total) {
        if (total == 0) {
            return 0.0;
        }
        return BigDecimal.valueOf(part)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP)
                .doubleValue();
    }

    private Long currentUserId() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return principal.getId();
    }
}
