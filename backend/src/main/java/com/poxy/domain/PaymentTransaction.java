package com.poxy.domain;

import com.poxy.domain.Enums.PaymentStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "payment_transactions")
@Getter @Setter @NoArgsConstructor
public class PaymentTransaction {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private UUID orderId;
    private String provider;
    private String gatewayTxId;
    private long amount;
    @Column(columnDefinition = "text")
    private String rawPayload;
    @Enumerated(EnumType.STRING)
    private PaymentStatus status;
    private Instant createdAt = Instant.now();
}
