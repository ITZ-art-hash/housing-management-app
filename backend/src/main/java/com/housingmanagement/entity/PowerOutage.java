package com.housingmanagement.entity;

import com.housingmanagement.enums.OutageStatus;
import com.housingmanagement.enums.PowerBackupType;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "power_outages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PowerOutage extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "property_id", nullable = false)
    private Property property;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "ended_at")
    private Instant endedAt;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reported_by", nullable = false)
    private User reportedBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private OutageStatus status = OutageStatus.ACTIVE;

    @Enumerated(EnumType.STRING)
    @Column(name = "power_backup_used", length = 20)
    private PowerBackupType powerBackupUsed;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;
}
