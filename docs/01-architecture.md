# 01. Kiến trúc hệ thống & Hạ tầng

## 1. Tổng quan kiến trúc

Hệ thống **Kiro** được thiết kế theo mô hình **Client – API Backend – Worker/Scheduler – Proxmox Hypervisor**, tách biệt hoàn toàn người dùng cuối khỏi giao diện quản trị Proxmox VE.

```mermaid
flowchart LR
    User["Sinh viên (Browser)"] -->|HTTPS / WSS| Proxy["Reverse Proxy (Nginx / Caddy)"]
    Proxy -->|Static SPA| FE["Frontend (Vite + ReactJS)"]
    Proxy -->|/api/* & /ws/console/*| BE["Backend (Spring Boot 3)"]
    BE -->|ACID & Flyway| PG[("PostgreSQL")]
    BE -->|Cache, Lock, Queue| RD[("Redis")]
    BE -->|PVEAPIToken HTTPS:8006 / WSS| PVE["Proxmox VE Cluster / Nodes"]
    GW["Cổng thanh toán (VietQR / PayOS / SePay)"] -->|Webhook POST| Proxy
```

### Vai trò từng thành phần

1. **Frontend (Vite + ReactJS + TypeScript)**
   - Giao diện người dùng (Client Portal): đăng ký/đăng nhập, chọn gói VPS, tạo đơn hàng, hiển thị mã QR thanh toán & theo dõi trạng thái real-time, bảng điều khiển VPS (Start/Stop/Reboot/Reinstall/Reset Password), biểu đồ tài nguyên và nhúng màn hình **noVNC** (`@novnc/novnc`).
   - Giao diện quản trị (Admin Portal): quản lý Node Proxmox, dải IP/NAT port, gói cước, OS Template, đơn hàng, giao dịch và xử lý sự cố.

2. **Backend (Spring Boot 3.x — Java 21)**
   - **REST API:** Xác thực JWT (Access + Refresh Token), phân quyền RBAC (`USER`, `ADMIN`), quản lý đơn hàng, xử lý Webhook thanh toán.
   - **Provisioning Worker:** Tiêu thụ job bất đồng bộ (tạo mới, cài lại OS, đổi mật khẩu, tạm khóa, xóa VM) để không làm nghẽn HTTP request.
   - **Scheduler (Cronjob):** Giải phóng đơn hàng quá hạn thanh toán, cảnh báo sắp hết hạn, tự động tạm ngưng (`SUSPEND`) và thu hồi (`TERMINATE`) VPS quá hạn.
   - **noVNC WebSocket Proxy:** Làm cầu nối bảo mật giữa `@novnc/novnc` trên trình duyệt và `vncwebsocket` của Proxmox mà không để lộ `PVEAPIToken` hay IP quản trị của Node.

3. **PostgreSQL**
   - Lưu trữ toàn bộ dữ liệu nghiệp vụ: người dùng, gói cước, node vật lý, pool IP/NAT, đơn hàng, giao dịch thanh toán, vòng đời VPS và bảng `provisioning_jobs` (Outbox/Job log đảm bảo không mất tác vụ nếu Redis khởi động lại).

4. **Redis**
   - **Cache:** Lưu thông số cấu hình ít đổi, cache trạng thái metrics VPS ngắn hạn (5–15 giây) để tránh spam Proxmox API.
   - **Rate Limiting:** Chống spam OTP, đăng nhập, tạo đơn hàng ảo hoặc bấm nút nguồn liên tục.
   - **Ephemeral Tickets:** Lưu one-time ticket cho kết nối WebSocket noVNC (TTL 30 giây).
   - **Distributed Lock & Queue Signal:** Khóa phân tán (Redisson / Redis Lock) khi chạy Scheduler đa instance hoặc cấp phát `vmid`/IP, kết hợp đẩy tín hiệu job cho Worker.

---

## 2. Thiết kế hạ tầng Proxmox VE

### 2.1. Phân chia tài nguyên & Gói cước cho sinh viên
Để tối ưu chi phí IPv4 nhưng vẫn đáp ứng đa dạng nhu cầu đồ án/học tập:

| Loại gói | Công nghệ Proxmox | Mạng | Mục đích sử dụng phù hợp |
| --- | --- | --- | --- |
| **Student NAT / LXC** | LXC Container hoặc KVM trên bridge nội bộ | 1 IP nội bộ (`10.10.x.x`) + NAT dải port (vd: 20 port TCP/UDP) qua 1 IPv4 chung + IPv6 | Chạy web nhỏ, bot Discord/Telegram, học Linux cơ bản với giá siêu rẻ |
| **Student KVM Standard** | KVM Full Virtualization + Cloud-Init | 1 IPv4 Public riêng + IPv6 | Cài Docker/Kubernetes, làm đồ án mạng/hệ thống, toàn quyền kernel |

### 2.2. Chuẩn bị trên mỗi Node Proxmox
1. **Storage:** Dùng SSD/NVMe Enterprise chạy RAID 1 / RAID 10 hoặc ZFS Mirror. Tách riêng storage cho OS Template và VM Disk (`local-lvm` hoặc `zfs-pool`).
2. **Network Bridges:**
   - `vmbr0`: Nối ra mạng Public (cấp cho gói KVM có IPv4 riêng).
   - `vmbr1` *(nếu bán NAT VPS)*: Bridge nội bộ (ví dụ `10.10.0.0/16`) đi qua `iptables` / `nftables` hoặc HAProxy/Nginx Stream để forward port.
3. **VM Templates (Cloud-Init):**
   - Dựng sẵn các template chuẩn (Ubuntu 22.04 LTS, Ubuntu 24.04 LTS, Debian 12, AlmaLinux 9) có cài `cloud-init` và `qemu-guest-agent`.
   - Cấu hình `qemu-guest-agent` giúp Spring Boot đọc được IP thực tế, trạng thái OS và đổi mật khẩu an toàn hơn.
4. **Phân quyền API (Least Privilege):**
   - Không dùng `root@pam` trong cấu hình Backend.
   - Tạo user riêng trên Proxmox (ví dụ `kiro-api@pve`), tạo Resource Pool (ví dụ `kiro-vms`), cấp API Token với các quyền cần thiết (`VM.Allocate`, `VM.Clone`, `VM.Config.*`, `VM.PowerMgmt`, `VM.Console`, `Datastore.AllocateSpace`, `SDN.Use`...).

---

## 3. Bảo mật & Chống lạm dụng (Abuse Prevention)

Đối tượng giá rẻ rất dễ bị lợi dụng để đào coin, DDoS hoặc gửi spam. Hệ thống cần áp dụng ngay từ đầu:

1. **Cách ly mạng quản trị:** Cổng `8006` của Proxmox chỉ mở cho IP của Backend Spring Boot (qua Firewall Datacenter hoặc VPN WireGuard), **tuyệt đối không mở public ra Internet**.
2. **Chặn Port nguy hiểm tại Proxmox Firewall:**
   - Bật Datacenter/VM Firewall mặc định cho mọi VM sinh viên.
   - Block outbound **Port 25** (chống spam mail làm bẩn IP), chặn các giao thức khuếch đại DDoS phổ biến, bật rule chống IP spoofing (`ipfilter` / MAC filter) để các VPS không giả mạo IP của nhau.
3. **Giới hạn tài nguyên (Fair-share):**
   - Giới hạn băng thông mạng (`rate` MB/s trên `net0`) và giới hạn Disk IOPS (`mbps_rd`, `mbps_wr`, `iops_rd`, `iops_wr`) trên từng gói để một VPS không làm treo toàn bộ Node.
4. **Bảo mật thông tin nhạy cảm ở Backend:**
   - `token_secret` của Proxmox Node lưu trong DB phải được mã hóa đối xứng (AES-256-GCM) trước khi ghi xuống PostgreSQL.
   - Mật khẩu `root` khởi tạo mặc định của VPS: chỉ gửi cho khách hoặc mã hóa khi lưu tạm, khuyến khích khách đổi mật khẩu hoặc dùng SSH Key ngay khi tạo đơn.
