package com.poxy.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.poxy.domain.Enums.*;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class Dtos {
    private Dtos() {}

    // ---------- Auth ----------
    public record RegisterRequest(
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotBlank @Size(max = 120) String fullName) {}

    public record LoginRequest(@NotBlank String email, @NotBlank String password) {}

    public record UserInfo(UUID id, String email, String fullName, UserRole role, boolean studentVerified,
                           String avatarUrl) {}

    public record UpdateProfileRequest(
            @Size(max = 120) String fullName,
            @Size(max = 300000) String avatarUrl) {}

    public record AuthResponse(String accessToken, String tokenType, long expiresInSeconds, UserInfo user) {}

    // ---------- Catalog ----------
    public record PlanView(UUID id, String code, String name, VmType vmType, int vcpu, int ramMb, int diskGb,
                           int bandwidthMbps, long priceMonthly, int studentDiscountPct, long availableStock) {}

    // ---------- Orders ----------
    /** NEW_VPS cần planId + osTemplateId + hostname. RENEW_VPS chỉ cần targetVpsId + months. */
    public record CreateOrderRequest(
            @NotNull OrderType orderType,
            UUID planId,
            UUID osTemplateId,
            UUID targetVpsId,
            @Pattern(regexp = "^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$",
                    message = "hostname chỉ gồm a-z, 0-9, dấu '-' (tối đa 63 ký tự)") String hostname,
            @Size(max = 2000) String sshPublicKey,
            @NotNull @Min(1) @Max(12) Integer months) {}

    public record PaymentInfo(String bankId, String accountNo, String accountName, long amount,
                              String transferContent, String qrUrl) {}

    public record OrderResponse(UUID id, String orderCode, OrderType orderType, OrderStatus status, UUID planId,
                                UUID targetVpsId, int months, long totalAmount, Instant paymentExpiresAt,
                                Instant paidAt, Instant createdAt, PaymentInfo payment) {}

    // ---------- VPS ----------
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record VpsResponse(UUID id, String hostname, VpsStatus status, UUID planId, String planName,
                              String osName, VmType planType, String ipAddress, Integer cidrPrefix, String gateway,
                              String username, Integer vmid, Instant expiresAt, Instant createdAt,
                              String rootPassword) {}

    public record PowerRequest(@NotBlank @Pattern(regexp = "start|stop|shutdown|reboot",
            message = "action phải là start, stop, shutdown hoặc reboot") String action) {}

    public record ReinstallRequest(@NotNull UUID osTemplateId) {}

    public record PasswordResponse(String password) {}

    public record ConsoleTicketResponse(String ticket, int expiresInSeconds, String wsPath) {}

    // ---------- Admin ----------
    public record NodeRequest(
            @NotBlank String name, @NotBlank String apiBaseUrl, @NotBlank String tokenId,
            @NotBlank String tokenSecret, String consolePassword, @NotBlank String defaultStorage,
            @NotBlank String publicBridge, String natBridge, @Min(1) int maxVcpu, @Min(1) int maxRamMb) {}

    public record NodeConsolePasswordRequest(@NotBlank String consolePassword) {}

    public record NodeResponse(UUID id, String name, String apiBaseUrl, String tokenId, String defaultStorage,
                               String publicBridge, String natBridge, int maxVcpu, int maxRamMb, boolean active) {}

    public record PlanRequest(
            @NotBlank String code, @NotBlank String name, @NotNull VmType vmType, @Min(1) int vcpu,
            @Min(128) int ramMb, @Min(1) int diskGb, @Min(1) int bandwidthMbps, @Min(0) long priceMonthly,
            @Min(0) @Max(100) int studentDiscountPct, Boolean active) {}

    public record OsTemplateRequest(
            @NotNull UUID nodeId, @NotBlank String name, @NotBlank String slug, @NotNull VmType vmType,
            @NotNull Integer proxmoxTemplateVmid, @NotBlank String defaultUser, Boolean active) {}

    public record IpPoolRequest(
            @NotNull UUID nodeId, @NotNull IpType ipType, @NotEmpty List<@NotBlank String> ips,
            @Min(1) @Max(128) int cidrPrefix, @NotBlank String gateway) {}
}
