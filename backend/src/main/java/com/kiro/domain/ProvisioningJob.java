package com.kiro.domain;

import com.kiro.domain.Enums.JobAction;
import com.kiro.domain.Enums.JobStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "provisioning_jobs")
@Getter @Setter @NoArgsConstructor
public class ProvisioningJob {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private UUID vpsId;
    private UUID orderId;
    @Enumerated(EnumType.STRING)
    private JobAction action;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, String> payload = new HashMap<>();
    @Enumerated(EnumType.STRING)
    private JobStatus status = JobStatus.QUEUED;
    private int attempts;
    @Column(columnDefinition = "text")
    private String errorMessage;
    private Instant createdAt = Instant.now();
    private Instant updatedAt = Instant.now();
}
