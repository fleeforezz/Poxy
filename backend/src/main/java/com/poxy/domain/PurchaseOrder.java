package com.poxy.domain;

import com.poxy.domain.Enums.OrderStatus;
import com.poxy.domain.Enums.OrderType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "orders")
@Getter @Setter @NoArgsConstructor
public class PurchaseOrder {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private String orderCode;
    private UUID userId;
    @Enumerated(EnumType.STRING)
    private OrderType orderType;
    private UUID planId;
    private UUID osTemplateId;
    private UUID targetVpsId;
    private UUID ipPoolId;
    private String hostname;
    @Column(columnDefinition = "text")
    private String sshPublicKey;
    private int months;
    private long totalAmount;
    @Enumerated(EnumType.STRING)
    private OrderStatus status = OrderStatus.PENDING_PAYMENT;
    private Instant paymentExpiresAt;
    private Instant paidAt;
    private Instant createdAt = Instant.now();
}
