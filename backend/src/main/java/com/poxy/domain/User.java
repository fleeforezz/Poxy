package com.poxy.domain;

import com.poxy.domain.Enums.UserRole;
import com.poxy.domain.Enums.UserStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor
public class User {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private String email;
    private String passwordHash;
    private String fullName;
    @Column(columnDefinition = "TEXT")
    private String avatarUrl;
    @Enumerated(EnumType.STRING)
    private UserRole role;
    private boolean studentVerified;
    @Enumerated(EnumType.STRING)
    private UserStatus status;
    private Instant createdAt = Instant.now();
}
