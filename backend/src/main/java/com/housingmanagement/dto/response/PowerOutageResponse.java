package com.housingmanagement.dto.response;

import com.housingmanagement.entity.PowerOutage;

import java.time.Instant;

public record PowerOutageResponse(
        Long id,
        Long propertyId,
        Instant startedAt,
        Instant endedAt,
        Integer durationMinutes,
        String status,
        String powerBackupUsed,
        String notes,
        String reportedByName
) {

    public static PowerOutageResponse from(PowerOutage outage) {
        return new PowerOutageResponse(
                outage.getId(),
                outage.getProperty().getId(),
                outage.getStartedAt(),
                outage.getEndedAt(),
                outage.getDurationMinutes(),
                outage.getStatus().name(),
                outage.getPowerBackupUsed() == null ? null : outage.getPowerBackupUsed().name(),
                outage.getNotes(),
                outage.getReportedBy() == null ? null
                        : (outage.getReportedBy().getFirstName() + " " + outage.getReportedBy().getLastName()));
    }
}
