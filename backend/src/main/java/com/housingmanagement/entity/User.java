package com.housingmanagement.entity;

import com.housingmanagement.enums.Gender;
import com.housingmanagement.enums.IdProofType;
import com.housingmanagement.enums.RenterVerificationStatus;
import com.housingmanagement.enums.Role;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class
User extends BaseEntity {

    @Column(name = "first_name", nullable = false, length = 100)
    private String firstName;

    @Column(name = "last_name", nullable = false, length = 100)
    private String lastName;

    @Column(name = "email", nullable = false, length = 255)
    private String email;

    @Column(name = "phone", length = 10)
    private String phone;

    @Column(name = "address", length = 500)
    private String address;

    @Enumerated(EnumType.STRING)
    @Column(name = "gender", nullable = false, length = 20)
    @Builder.Default
    private Gender gender = Gender.NOT_SPECIFIED;

    @Column(name = "password", nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, length = 20)
    private Role role;

    @Column(name = "email_verified", nullable = false)
    @Builder.Default
    private boolean emailVerified = false;

    @Column(name = "failed_login_score", nullable = false, precision = 3, scale = 1)
    @Builder.Default
    private BigDecimal failedLoginScore = BigDecimal.ZERO;

    @Column(name = "locked_until")
    private Instant lockedUntil;

    @Enumerated(EnumType.STRING)
    @Column(name = "id_proof_type", length = 30)
    private IdProofType idProofType;

    @Column(name = "id_proof_url", length = 500)
    private String idProofUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "renter_verification_status", length = 20)
    private RenterVerificationStatus renterVerificationStatus;

    @Column(name = "agreed_to_terms_at")
    private Instant agreedToTermsAt;
}
