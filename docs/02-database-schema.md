# 02. Thiết kế cơ sở dữ liệu (PostgreSQL & Redis)

Hệ thống sử dụng **PostgreSQL** làm nguồn dữ liệu chính (Single Source of Truth) với công cụ migration **Flyway**, kết hợp **Redis** cho cache, khóa phân tán, vé console ngắn hạn và tín hiệu hàng đợi.

---

## 1. Sơ đồ quan hệ thực thể (ERD)

```mermaid
erDiagram
    users ||--o{ orders : places
    users ||--o{ vps_instances : owns
    plans ||--o{ orders : "selected in"
    plans ||--o{ vps_instances : "applied to"
    os_templates ||--o{ orders : "selected in"
    os_templates ||--o{ vps_instances : "installed on"
    nodes ||--o{ ip_pools : hosts
    nodes ||--o{ os_templates : stores
    nodes ||--o{ vps_instances : runs
    orders ||--o{ payment_transactions : has
    orders ||--o| vps_instances : "creates or renews"
    ip_pools ||--o| vps_instances : "assigned to"
    vps_instances ||--o{ provisioning_jobs : executes
```

---

## 2. Chi tiết các bảng PostgreSQL

### 2.1. Nhóm người dùng (`users`)
| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| `id` | `UUID` (PK) | Mã người dùng |
| `email` | `VARCHAR(255)` (UNIQUE) | Email đăng nhập |
| `password_hash` | `VARCHAR(255)` | Mật khẩu băm (BCrypt/Argon2) |
| `full_name` | `VARCHAR(120)` | Họ tên |
| `role` | `VARCHAR(20)` | `USER`, `ADMIN` |
| `is_student_verified` | `BOOLEAN` | Đã xác thực sinh viên (qua email `.edu.vn` / thủ công) |
| `status` | `VARCHAR(20)` | `ACTIVE`, `BANNED` |
| `created_at` | `TIMESTAMPTZ` | Thời điểm tạo |

### 2.2. Nhóm hạ tầng Proxmox (`nodes`, `os_templates`, `ip_pools`, `plans`)

#### `nodes`
| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| `id` | `UUID` (PK) | Mã node |
| `name` | `VARCHAR(64)` (UNIQUE) | Tên node trên Proxmox (vd: `pve-hn-01`) |
| `api_base_url` | `VARCHAR(255)` | URL API (vd: `https://10.8.0.10:8006/api2/json`) |
| `token_id` | `VARCHAR(128)` | `kiro-api@pve!backend` |
| `token_secret_enc` | `TEXT` | Token secret đã mã hóa AES-256-GCM |
| `tls_fingerprint` | `VARCHAR(128)` | SHA-256 cert fingerprint của node (tăng bảo mật TLS) |
| `default_storage` | `VARCHAR(64)` | Storage chứa disk VM (vd: `local-lvm`, `zfs-nvme`) |
| `public_bridge` | `VARCHAR(32)` | Bridge mạng public (`vmbr0`) |
| `nat_bridge` | `VARCHAR(32)` | Bridge mạng NAT (`vmbr1`), nullable |
| `max_vcpu` | `INT` | Ngưỡng vCPU cho phép cấp phát |
| `max_ram_mb` | `INT` | Ngưỡng RAM (MB) cho phép cấp phát |
| `is_active` | `BOOLEAN` | Còn nhận đơn mới hay không |

#### `os_templates`
| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| `id` | `UUID` (PK) | Mã template |
| `node_id` | `UUID` (FK -> `nodes.id`) | Node lưu template |
| `name` | `VARCHAR(100)` | Tên hiển thị (vd: `Ubuntu 22.04 LTS`) |
| `slug` | `VARCHAR(50)` | Định danh (vd: `ubuntu-22.04`) |
| `vm_type` | `VARCHAR(10)` | `KVM` hoặc `LXC` |
| `proxmox_template_vmid` | `INT` | VMID mẫu trên Proxmox (vd: `9000`) |
| `default_user` | `VARCHAR(32)` | User mặc định (`root` hoặc `ubuntu`) |
| `is_active` | `BOOLEAN` | Cho phép khách chọn |

#### `plans`
| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| `id` | `UUID` (PK) | Mã gói cước |
| `code` | `VARCHAR(50)` (UNIQUE) | Mã gói (`sv-basic`, `sv-docker`) |
| `name` | `VARCHAR(100)` | Tên gói |
| `vm_type` | `VARCHAR(10)` | `KVM`, `LXC`, `NAT` |
| `vcpu` | `INT` | Số core CPU |
| `ram_mb` | `INT` | Dung lượng RAM (MB) |
| `disk_gb` | `INT` | Dung lượng SSD/NVMe (GB) |
| `bandwidth_mbps` | `INT` | Giới hạn băng thông cổng mạng (Mbps) |
| `price_monthly` | `BIGINT` | Giá theo tháng (VND, lưu số nguyên) |
| `student_discount_pct` | `INT` | % giảm giá cho sinh viên đã xác thực (0–100) |
| `is_active` | `BOOLEAN` | Đang mở bán |

#### `ip_pools`
| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| `id` | `UUID` (PK) | Mã IP |
| `node_id` | `UUID` (FK -> `nodes.id`) | Thuộc node nào |
| `ip_type` | `VARCHAR(16)` | `PUBLIC_V4` hoặc `INTERNAL_NAT` |
| `ip_address` | `VARCHAR(45)` | Địa chỉ IP (vd: `103.x.x.15` hoặc `10.10.1.15`) |
| `cidr_prefix` | `INT` | Vd: `24` |
| `gateway` | `VARCHAR(45)` | Gateway mạng |
| `vlan_tag` | `INT` | VLAN tag nếu dùng (nullable) |
| `status` | `VARCHAR(20)` | `AVAILABLE`, `RESERVED`, `ASSIGNED` |
| `reserved_order_id` | `UUID` (nullable) | Đơn hàng đang giữ chỗ tạm khi chờ thanh toán |
| `reserved_until` | `TIMESTAMPTZ` (nullable) | Thời điểm tự nhả IP nếu chưa thanh toán |
| `vps_id` | `UUID` (nullable) | VPS đang sử dụng IP này |

> **Lưu ý cho gói NAT VPS:** Nếu triển khai gói NAT dùng chung 1 IPv4 public, có thể bổ sung bảng `nat_port_allocations` (`id`, `vps_id`, `public_ip`, `external_port_start`, `external_port_end`, `ssh_port`) để lưu các dải port đã cấp cho từng VPS.

---

### 2.3. Nhóm đơn hàng & Thanh toán (`orders`, `payment_transactions`)

#### `orders` (Mô hình thanh toán theo từng đơn hàng)
| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| `id` | `UUID` (PK) | Mã đơn hàng |
| `order_code` | `VARCHAR(32)` (UNIQUE) | Mã hiển thị ngắn gọn (vd: `KIRO261201001`, dùng làm nội dung CK) |
| `user_id` | `UUID` (FK -> `users.id`) | Khách đặt hàng |
| `order_type` | `VARCHAR(20)` | `NEW_VPS`, `RENEW_VPS` |
| `plan_id` | `UUID` (FK -> `plans.id`) | Gói dịch vụ |
| `os_template_id` | `UUID` (FK -> `os_templates.id`, nullable) | OS chọn khi mua mới |
| `target_vps_id` | `UUID` (FK -> `vps_instances.id`, nullable) | ID VPS (bắt buộc nếu `RENEW_VPS`, hoặc gán sau khi tạo `NEW_VPS`) |
| `hostname` | `VARCHAR(64)` | Hostname khách nhập khi tạo mới |
| `ssh_public_key` | `TEXT` (nullable) | SSH Key tùy chọn |
| `months` | `INT` | Số tháng thuê (`1`, `3`, `6`, `12`) |
| `total_amount` | `BIGINT` | Tổng tiền phải thanh toán (VND) |
| `status` | `VARCHAR(24)` | `PENDING_PAYMENT`, `PAID`, `PROVISIONING`, `COMPLETED`, `EXPIRED`, `CANCELLED`, `FAILED` |
| `payment_expires_at` | `TIMESTAMPTZ` | Hạn thanh toán đơn (vd: +15 phút từ lúc tạo) |
| `paid_at` | `TIMESTAMPTZ` (nullable) | Thời điểm ghi nhận tiền về |
| `created_at` | `TIMESTAMPTZ` | Thời điểm tạo đơn |

#### `payment_transactions`
| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| `id` | `UUID` (PK) | Mã giao dịch |
| `order_id` | `UUID` (FK -> `orders.id`) | Thuộc đơn hàng nào |
| `provider` | `VARCHAR(32)` | `PAYOS`, `SEPAY`, `VNPAY`, `MANUAL` |
| `gateway_tx_id` | `VARCHAR(128)` (UNIQUE) | Mã giao dịch từ ngân hàng/cổng thanh toán (chống xử lý trùng) |
| `amount` | `BIGINT` | Số tiền thực nhận |
| `raw_payload` | `JSONB` | Dữ liệu webhook thô phục vụ đối soát |
| `status` | `VARCHAR(20)` | `SUCCESS`, `MISMATCH_AMOUNT`, `FAILED` |
| `created_at` | `TIMESTAMPTZ` | Thời điểm nhận webhook |

---

### 2.4. Nhóm máy ảo & Hàng đợi (`vps_instances`, `provisioning_jobs`, `audit_logs`)

#### `vps_instances`
| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| `id` | `UUID` (PK) | Mã VPS trên Portal |
| `user_id` | `UUID` (FK -> `users.id`) | Chủ sở hữu |
| `node_id` | `UUID` (FK -> `nodes.id`) | Node đang chạy VM |
| `plan_id` | `UUID` (FK -> `plans.id`) | Gói hiện tại |
| `os_template_id` | `UUID` (FK -> `os_templates.id`) | OS hiện tại |
| `vmid` | `INT` | VMID trên Proxmox (Unique trên mỗi Node) |
| `hostname` | `VARCHAR(64)` | Tên máy |
| `ip_pool_id` | `UUID` (FK -> `ip_pools.id`, nullable) | IP đang gắn |
| `root_password_enc` | `TEXT` (nullable) | Mật khẩu root ban đầu mã hóa (có thể xóa sau khi khách đổi) |
| `status` | `VARCHAR(24)` | `PROVISIONING`, `RUNNING`, `STOPPED`, `SUSPENDED`, `TERMINATED`, `ERROR` |
| `expires_at` | `TIMESTAMPTZ` | Thời điểm hết hạn sử dụng |
| `suspended_at` | `TIMESTAMPTZ` (nullable) | Thời điểm bị tạm khóa do quá hạn |
| `terminated_at` | `TIMESTAMPTZ` (nullable) | Thời điểm bị xóa vĩnh viễn |
| `created_at` | `TIMESTAMPTZ` | Thời điểm tạo |

#### `provisioning_jobs`
Lưu trạng thái các tác vụ bất đồng bộ với Proxmox để có thể retry an toàn:
| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| `id` | `UUID` (PK) | Mã job |
| `order_id` | `UUID` (nullable) | Đơn hàng liên quan |
| `vps_id` | `UUID` | VPS liên quan |
| `action` | `VARCHAR(32)` | `CREATE_VPS`, `REINSTALL_OS`, `RESET_PASSWORD`, `SUSPEND_VPS`, `UNSUSPEND_VPS`, `TERMINATE_VPS` |
| `proxmox_upid` | `VARCHAR(255)` (nullable) | Task UPID trả về từ Proxmox |
| `payload` | `JSONB` | Tham số đầu vào (OS mới, mật khẩu mới...) |
| `status` | `VARCHAR(20)` | `QUEUED`, `RUNNING`, `SUCCEEDED`, `FAILED` |
| `attempts` | `INT` | Số lần đã thử |
| `error_message` | `TEXT` (nullable) | Lỗi chi tiết nếu thất bại |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | Thời gian tạo và cập nhật |

#### `audit_logs`
Ghi lại mọi hành động quan trọng (`actor_id`, `action`, `target_type`, `target_id`, `ip_address`, `metadata` JSONB, `created_at`) phục vụ tra soát lỗi hoặc xử lý khiếu nại.

---

## 3. Quy ước sử dụng Redis

| Mục đích | Cấu trúc Key | TTL | Ghi chú |
| --- | --- | --- | --- |
| Refresh Token / Blacklist | `auth:rt:{userId}:{jti}` | 7 ngày | Hỗ trợ logout & thu hồi token |
| Rate Limit tạo đơn / Auth | `rl:{scope}:{ipOrUser}` | 1–5 phút | Chặn spam tạo đơn giữ IP ảo |
| Cache metrics VPS | `vps:metrics:{vpsId}` | 10 giây | Giảm tải gọi Proxmox `status/current` |
| Vé mở Console noVNC | `console:ticket:{ticketId}` | 30 giây | Lưu JSON `{userId, vpsId, nodeId, vmid, pveTicket, port}`, dùng 1 lần (`GETDEL`) |
| Khóa phân tán | `lock:ip_alloc:{nodeId}` / `lock:vmid:{nodeId}` | 10 giây | Đảm bảo không trùng `vmid` hoặc `ip` |
| Tín hiệu Queue | Stream `kiro:provisioning:jobs` | — | Đánh thức Worker xử lý `provisioning_jobs` ngay lập tức |
