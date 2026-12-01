package com.poxy.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "poxy")
public record PoxyProperties(
        String encryptionKey,
        Jwt jwt,
        Proxmox proxmox,
        Payment payment,
        Order order,
        Lifecycle lifecycle,
        Admin admin,
        Dev dev) {

    public record Jwt(String secret, long ttlMinutes) {}
    public record Proxmox(boolean mock, boolean insecureTls) {}
    public record Payment(String webhookSecret, String bankId, String accountNo, String accountName) {}
    public record Order(int expireMinutes, int maxPendingPerUser) {}
    public record Lifecycle(int suspendedGraceDays) {}
    public record Admin(String email, String password) {}
    public record Dev(boolean seedDemoData, boolean simulatePaymentEnabled) {}
}
