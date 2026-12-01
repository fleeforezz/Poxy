package com.poxy.domain;

import com.poxy.domain.Enums.VmType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "os_templates")
@Getter @Setter @NoArgsConstructor
public class OsTemplate {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private UUID nodeId;
    private String name;
    private String slug;
    @Enumerated(EnumType.STRING)
    private VmType vmType;
    private Integer proxmoxTemplateVmid;
    private String defaultUser;
    private boolean active = true;
}
