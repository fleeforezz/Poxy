package com.kiro.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "nodes")
@Getter @Setter @NoArgsConstructor
public class Node {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    /** Tên node trên Proxmox (dùng trong URL API). */
    private String name;
    private String apiBaseUrl;
    private String tokenId;
    private String tokenSecretEnc;
    private String consolePasswordEnc;
    private String defaultStorage;
    private String publicBridge;
    private String natBridge;
    private int maxVcpu;
    private int maxRamMb;
    private boolean active = true;
}
