package com.housingmanagement.entity;

import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.RenovationStage;
import com.housingmanagement.enums.SocialEnvironment;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "properties")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Property extends BaseEntity {

    @Column(name = "title", nullable = false, length = 150)
    private String title;

    @Column(name = "address", nullable = false, length = 255)
    private String address;

    @Column(name = "city", nullable = false, length = 100)
    private String city;

    @Column(name = "state", nullable = false, length = 100)
    private String state;

    @Column(name = "zip_code", nullable = false, length = 20)
    private String zipCode;

    @Column(name = "phone", length = 10)
    private String phone;

    @Column(name = "price", nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(name = "bedrooms", nullable = false)
    private Integer bedrooms;

    @Column(name = "bathrooms", nullable = false)
    private Integer bathrooms;

    @Column(name = "area_sqft", nullable = false)
    private Integer areaSqft;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private PropertyStatus status;

    @Column(name = "description", length = 2000)
    private String description;

    @Column(name = "floors", nullable = false)
    private Integer floors;

    @Column(name = "has_pool", nullable = false)
    private boolean hasPool;

    @Column(name = "year_built")
    private Integer yearBuilt;

    @Enumerated(EnumType.STRING)
    @Column(name = "condition_status", nullable = false, length = 20)
    private ConditionStatus conditionStatus;

    @Column(name = "integrity_score", nullable = false)
    private Integer integrityScore;

    @Column(name = "under_renovation", nullable = false)
    private boolean underRenovation;

    @Enumerated(EnumType.STRING)
    @Column(name = "renovation_stage", length = 20)
    private RenovationStage renovationStage;

    @Enumerated(EnumType.STRING)
    @Column(name = "location_rating", nullable = false, length = 20)
    private LocationRating locationRating;

    @Column(name = "distance_to_healthcare")
    private Double distanceToHealthcare;

    @Column(name = "distance_to_education")
    private Double distanceToEducation;

    @Column(name = "distance_to_major_roads")
    private Double distanceToMajorRoads;

    @Column(name = "fire_department_response_time")
    private Double fireDepartmentResponseTime;

    @Enumerated(EnumType.STRING)
    @Column(name = "community_environment", nullable = false, length = 20)
    private CommunityEnvironment communityEnvironment;

    @Enumerated(EnumType.STRING)
    @Column(name = "social_environment", nullable = false, length = 20)
    private SocialEnvironment socialEnvironment;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "has_security_guard", nullable = false)
    private boolean hasSecurityGuard;

    @Column(name = "has_gated_entry", nullable = false)
    private boolean hasGatedEntry;

    @Column(name = "has_cctv", nullable = false)
    private boolean hasCctv;

    @Column(name = "has_biometric_access", nullable = false)
    private boolean hasBiometricAccess;

    @Column(name = "has_intercom", nullable = false)
    private boolean hasIntercom;

    @Column(name = "female_only_floors", nullable = false)
    private boolean femaleOnlyFloors;

    @Column(name = "visitor_logging_policy", nullable = false)
    private boolean visitorLoggingPolicy;

    @Column(name = "maintenance_fee", precision = 12, scale = 2)
    private BigDecimal maintenanceFee;

    @Column(name = "hoa_fee", precision = 12, scale = 2)
    private BigDecimal hoaFee;

    @Column(name = "estimated_utilities", precision = 12, scale = 2)
    private BigDecimal estimatedUtilities;

    @Column(name = "security_deposit", precision = 12, scale = 2)
    private BigDecimal securityDeposit;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;
}
