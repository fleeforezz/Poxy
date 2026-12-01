package com.poxy.domain;

import com.poxy.domain.Enums.VmType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "plans")
@Getter @Setter @NoArgsConstructor
public class Plan {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private String code;
    private String name;
    @Enumerated(EnumType.STRING)
    private VmType vmType;
    private int vcpu;
    private int ramMb;
    private int diskGb;
    private int bandwidthMbps;
    private long priceMonthly;
    private int studentDiscountPct;
    private boolean active = true;
}
