package com.poxy.domain;

import com.poxy.domain.Enums.IpStatus;
import com.poxy.domain.Enums.IpType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ip_pools")
@Getter @Setter @NoArgsConstructor
public class IpPool {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private UUID nodeId;
    @Enumerated(EnumType.STRING)
    private IpType ipType;
    private String ipAddress;
    private int cidrPrefix;
    private String gateway;
    @Enumerated(EnumType.STRING)
    private IpStatus status = IpStatus.AVAILABLE;
    private UUID reservedOrderId;
    private Instant reservedUntil;
    private UUID vpsId;
}
