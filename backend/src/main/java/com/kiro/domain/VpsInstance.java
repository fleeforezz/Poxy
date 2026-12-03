package com.kiro.domain;

import com.kiro.domain.Enums.VpsStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "vps_instances")
@Getter @Setter @NoArgsConstructor
public class VpsInstance {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private UUID userId;
    private UUID nodeId;
    private UUID planId;
    private UUID osTemplateId;
    private Integer vmid;
    private String hostname;
    private UUID ipPoolId;
    @Column(columnDefinition = "text")
    private String sshPublicKey;
    @Column(columnDefinition = "text")
    private String rootPasswordEnc;
    @Enumerated(EnumType.STRING)
    private VpsStatus status = VpsStatus.PROVISIONING;
    private Instant expiresAt;
    private Instant suspendedAt;
    private Instant terminatedAt;
    private Instant createdAt = Instant.now();
}
