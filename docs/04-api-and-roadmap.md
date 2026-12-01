# 04. Đặc tả API, Cấu trúc dự án & Lộ trình phát triển

## 1. Danh sách API cốt lõi

Tất cả API sử dụng prefix `/api/v1` và chuẩn phản hồi JSON thống nhất.

### 1.1. Xác thực (`Auth`)
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `POST` | `/auth/register` | Đăng ký tài khoản mới (hỗ trợ kiểm tra email `.edu.vn`) |
| `POST` | `/auth/verify-email` | Xác thực email qua OTP/Token (lưu trên Redis) |
| `POST` | `/auth/login` | Đăng nhập, trả về Access Token + Refresh Token |
| `POST` | `/auth/refresh` | Cấp lại Access Token |
| `POST` | `/auth/logout` | Thu hồi Refresh Token trên Redis |

### 1.2. Danh mục công khai (`Catalog`)
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET` | `/plans` | Lấy danh sách gói VPS đang mở bán (kèm tồn kho IP còn trống theo từng loại) |
| `GET` | `/os-templates` | Lấy danh sách hệ điều hành hỗ trợ |

### 1.3. Đơn hàng & Thanh toán (`Orders & Webhooks`)
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `POST` | `/orders` | Tạo đơn mua mới (`NEW_VPS`) hoặc gia hạn (`RENEW_VPS`), trả về QR thanh toán |
| `GET` | `/orders` | Danh sách đơn hàng của người dùng |
| `GET` | `/orders/{id}` | Chi tiết đơn hàng & trạng thái thanh toán (Frontend poll hoặc SSE để chuyển trang tự động) |
| `POST` | `/orders/{id}/cancel` | Hủy đơn đang `PENDING_PAYMENT` và nhả IP đang giữ chỗ |
| `POST` | `/webhooks/payment/{provider}` | Nhận thông báo biến động số dư từ PayOS / SePay / Casso (xác thực HMAC) |

### 1.4. Quản lý VPS cho sinh viên (`VPS Portal`)
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET` | `/vps` | Danh sách VPS của tôi |
| `GET` | `/vps/{id}` | Chi tiết cấu hình, IP/Port NAT, mật khẩu khởi tạo, ngày hết hạn |
| `GET` | `/vps/{id}/metrics` | Thông số CPU, RAM, Disk, Network (cache 10s trên Redis) |
| `POST` | `/vps/{id}/power` | Thao tác nguồn (`start`, `stop`, `shutdown`, `reboot`) |
| `POST` | `/vps/{id}/reinstall` | Cài lại hệ điều hành (tạo job `REINSTALL_OS`) |
| `POST` | `/vps/{id}/reset-password` | Đổi mật khẩu root/user mặc định |
| `POST` | `/vps/{id}/console-ticket` | Xin vé ngắn hạn (30s) để mở màn hình noVNC |
| `WS` | `/ws/console?ticket=...` | WebSocket Proxy chuyển tiếp màn hình noVNC từ Proxmox |

### 1.5. Quản trị viên (`Admin` — yêu cầu Role `ADMIN`)
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET/POST/PATCH` | `/admin/nodes` | Khai báo và kiểm tra kết nối Node Proxmox (`test-connection`) |
| `GET/POST` | `/admin/ip-pools` | Import dải IPv4 hoặc pool NAT vào hệ thống |
| `GET/POST/PATCH` | `/admin/plans` | Tạo/chỉnh sửa gói VPS & giá sinh viên |
| `GET/POST/PATCH` | `/admin/os-templates` | Đồng bộ / cấu hình VMID template từ Proxmox |
| `GET` | `/admin/orders` | Tra soát đơn hàng, xử lý đơn `MISMATCH_AMOUNT` hoặc `FAILED` |
| `POST` | `/admin/vps/{id}/suspend` | Tạm khóa thủ công (vd: vi phạm ToS, đào coin) |
| `POST` | `/admin/provisioning-jobs/{id}/retry` | Chạy lại job cấp phát bị lỗi |

---

## 2. Cấu trúc thư mục dự án đề xuất

Sử dụng mô hình **Monorepo** trong thư mục `Poxy/`:

```text
Poxy/
├── docs/                           # Tài liệu thiết kế dự án
├── docker-compose.yml              # PostgreSQL + Redis cho môi trường dev
├── backend/                        # Spring Boot 3 (Java 21 + Maven/Gradle)
│   ├── src/main/java/com/poxy/
│   │   ├── config/                 # Security, JWT, Redis, WebClient (Proxmox SSL), WebSocket
│   │   ├── common/                 # Exception, ApiResponse, Crypto (AES), DistributedLock
│   │   ├── modules/
│   │   │   ├── auth/               # Đăng ký, đăng nhập, OTP xác thực
│   │   │   ├── catalog/            # Plans, OS Templates
│   │   │   ├── infra/              # Nodes, IP Pools, Proxmox REST Client & WS Proxy
│   │   │   ├── order/              # Orders, Payment Gateway Client, Webhook Handler
│   │   │   ├── vps/                # VPS Management, Metrics, Power, Console
│   │   │   └── worker/             # Provisioning Worker, Lifecycle Cronjobs
│   └── src/main/resources/
│       ├── application.yml
│       └── db/migration/           # Flyway SQL scripts (V1__init.sql, ...)
└── frontend/                       # Vite + ReactJS + TypeScript
    ├── src/
    │   ├── api/                    # Axios/Fetch client + TanStack Query hooks
    │   ├── components/             # UI components, VpsConsoleModal (noVNC), QrPaymentBox
    │   ├── layouts/                # PublicLayout, DashboardLayout, AdminLayout
    │   ├── pages/
    │   │   ├── public/             # Landing, Pricing, Login, Register
    │   │   ├── portal/             # MyVpsList, VpsDetail, Checkout, OrderHistory
    │   │   └── admin/              # Nodes, IpPools, Plans, Orders
    │   └── stores/                 # Auth store (Zustand / Context)
    └── package.json
```

---

## 3. Lộ trình triển khai từng giai đoạn (MVP Roadmap)

### Giai đoạn 1: Khởi tạo & Nền tảng dữ liệu (Tuần 1)
- Dựng `docker-compose.yml` chạy **PostgreSQL** và **Redis** local.
- Khởi tạo project **Spring Boot 3** (Flyway, Spring Security JWT, Redis) và **Vite ReactJS** (TailwindCSS, React Router, TanStack Query).
- Viết migration DB (`V1__init.sql`), hệ thống Auth (Đăng ký/Đăng nhập/Xác thực email) và CRUD cơ bản cho Admin (Node, Plan, OS Template, IP Pool).

### Giai đoạn 2: Nghiệp vụ Đặt hàng & Thanh toán VietQR (Tuần 2)
- Xây dựng luồng tạo đơn `NEW_VPS` kèm giữ chỗ IP tạm 15 phút (`RESERVED`).
- Tích hợp 1 cổng thanh toán VietQR có hỗ trợ Webhook sandbox (khuyên dùng **PayOS** hoặc **SePay** vì dễ tích hợp với tài khoản ngân hàng VN và có webhook tức thời).
- Hoàn thiện Webhook Idempotency + Scheduler dọn đơn hàng hết hạn thanh toán.
- Trên React: màn hình Checkout hiển thị QR code và tự động polling trạng thái đơn mỗi 3 giây.

### Giai đoạn 3: Kết nối Proxmox & Bảng điều khiển VPS (Tuần 3–4)
- Chuẩn bị 1 server test cài Proxmox VE + 1 VM Template Cloud-Init.
- Viết `ProxmoxApiClient` trong Spring Boot (clone, poll UPID, resize, config Cloud-Init, start/stop/reboot, xóa VM).
- Viết `ProvisioningWorker` đọc `provisioning_jobs` để tự động cấp VPS ngay sau khi nhận Webhook `PAID`.
- Xây dựng WebSocket Proxy (`/ws/console`) và tích hợp `@novnc/novnc` trên giao diện React.

### Giai đoạn 4: Vòng đời tự động, Chống lạm dụng & Beta Test (Tuần 5)
- Viết Cronjob nhắc gia hạn, tự động `SUSPEND` khi quá hạn, tự động `TERMINATE` + thu hồi IP sau 7 ngày, và luồng đơn `RENEW_VPS`.
- Bổ sung giới hạn tốc độ mạng (`rate`), Firewall Proxmox chặn port 25, Rate Limit trên Redis.
- Mời 5–10 sinh viên chạy thử nghiệm thực tế (Beta) để tinh chỉnh UX và sửa lỗi trước khi mở bán công khai.

---

## 4. Checklist trước khi đưa lên Production
- [ ] Khóa cổng `8006` của Proxmox bằng Firewall/VPN, chỉ cho phép IP của Backend Spring Boot truy cập.
- [ ] Cấu hình `token_secret` và `jwt_secret` qua biến môi trường, không commit vào Git.
- [ ] Kiểm thử trường hợp Webhook gửi trùng 2 lần và trường hợp chuyển thiếu tiền.
- [ ] Kiểm thử nhả IP tự động khi đơn hàng hết hạn 15 phút.
- [ ] Sao lưu PostgreSQL tự động hằng ngày (pg_dump lên S3/Cloud Storage ngoài server).
- [ ] Công bố rõ Điều khoản sử dụng (ToS) cấm DDoS, đào coin, spam, scan port.
