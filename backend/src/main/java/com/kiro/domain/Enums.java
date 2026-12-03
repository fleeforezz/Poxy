package com.kiro.domain;

public final class Enums {
    private Enums() {}

    public enum UserRole { USER, ADMIN }
    public enum UserStatus { ACTIVE, BANNED }
    /** Loại gói / loại template. Template chỉ dùng KVM hoặc LXC; gói có thể là NAT. */
    public enum VmType { KVM, LXC, NAT }
    public enum IpType { PUBLIC_V4, INTERNAL_NAT }
    public enum IpStatus { AVAILABLE, RESERVED, ASSIGNED }
    public enum OrderType { NEW_VPS, RENEW_VPS }
    public enum OrderStatus { PENDING_PAYMENT, PAID, PROVISIONING, COMPLETED, EXPIRED, CANCELLED, FAILED }
    public enum PaymentStatus { SUCCESS, MISMATCH_AMOUNT, NEEDS_REVIEW }
    public enum VpsStatus { PROVISIONING, RUNNING, STOPPED, SUSPENDED, TERMINATED, ERROR }
    public enum JobAction { CREATE_VPS, REINSTALL_OS, SUSPEND_VPS, UNSUSPEND_VPS, TERMINATE_VPS }
    public enum JobStatus { QUEUED, RUNNING, SUCCEEDED, FAILED }
}
