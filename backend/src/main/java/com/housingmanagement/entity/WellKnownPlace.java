package com.housingmanagement.entity;

import com.housingmanagement.enums.PlaceCategory;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "well_known_places")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WellKnownPlace extends BaseEntity {

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @Column(name = "city", length = 100)
    private String city;

    @Column(name = "state", length = 100)
    private String state;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false, length = 30)
    private PlaceCategory category;

    // `isActive`/`active` is inherited from BaseEntity (maps to the `is_active` column) —
    // deliberately not redeclared here to avoid a duplicate mapping to the same column.
}
