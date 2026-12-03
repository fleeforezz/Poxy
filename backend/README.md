# Kiro Backend

Spring Boot 3 (Java 21, `com.kiro`) + PostgreSQL + Redis. Swagger UI để test API.

## Yêu cầu
- JDK 21
- Maven 3.9+
- Docker (để chạy PostgreSQL + Redis), hoặc tự cài 2 dịch vụ này

## Chạy
```bash
# 1. Từ thư mục gốc dự án: bật PostgreSQL + Redis
docker compose up -d

# 2. Chạy backend
cd backend
mvn spring-boot:run
```

Mở **http://localhost:8080/swagger-ui.html**.

Mặc định `kiro.proxmox.mock=true`: dùng Proxmox giả lập nên **không cần server Proxmox thật**; mọi luồng (đặt hàng → thanh toán → cấp VPS → bật/tắt → gia hạn) đều chạy được.

## Tài khoản & dữ liệu demo
Khi khởi động lần đầu (`SEED_DEMO_DATA=true`) hệ thống tạo:
- Admin: `admin@kiro.local` / `Admin@12345`
- 1 node giả lập, 3 gói (KVM 1, KVM 2, NAT 1), 2 hệ điều hành, 20 IP

## Kịch bản test trên Swagger
1. `POST /auth/register` với email `ban@student.edu.vn` (giá sinh viên giảm 20%) → copy `accessToken` → **Authorize**.
2. `GET /plans`, `GET /os-templates` → lấy `planId`, `osTemplateId`.
3. `POST /orders` (`NEW_VPS`, `months`: 1, `hostname`: `my-vps`) → nhận `totalAmount` + `qrUrl`. IP đã được giữ chỗ 15 phút.
4. `POST /dev/orders/{id}/simulate-payment` → giả lập khách đã chuyển khoản (hoặc gọi `/webhooks/payment` có chữ ký HMAC).
5. Đợi ~5 giây, `GET /orders/{id}` → `COMPLETED`; `GET /vps` → VPS `RUNNING`; `GET /vps/{id}` xem IP + mật khẩu.
6. Thử `/vps/{id}/power`, `/metrics`, `/reset-password`, `/reinstall`, `/console-ticket`.
7. Gia hạn: `POST /orders` với `orderType=RENEW_VPS`, `targetVpsId` → thanh toán lại.
8. Đăng nhập admin để dùng nhóm `/admin/*` (node, gói, IP, đơn hàng, job...).

### Tạo chữ ký webhook (PowerShell)
```powershell
$body = '{"gatewayTxId":"TX001","orderCode":"KIROXXXXXXXX","amount":48000}'
$h = [System.Security.Cryptography.HMACSHA256]::new([Text.Encoding]::UTF8.GetBytes("dev-webhook-secret"))
($h.ComputeHash([Text.Encoding]::UTF8.GetBytes($body)) | ForEach-Object { $_.ToString("x2") }) -join ""
```
Gửi `POST /api/v1/webhooks/payment` với header `X-Signature: <chuỗi hex>`.

## Dùng Proxmox thật
Đặt biến môi trường `PROXMOX_MOCK=false` (và `PROXMOX_INSECURE_TLS=true` nếu cert tự ký, chỉ dùng dev), rồi dùng `POST /admin/nodes` khai báo node thật + API token, thêm template/IP thật.
Hiện chỉ hỗ trợ clone KVM Cloud-Init.

## Biến môi trường quan trọng (production)
`JWT_SECRET`, `ENCRYPTION_KEY`, `PAYMENT_WEBHOOK_SECRET`, `ADMIN_PASSWORD`, `DB_*`, `REDIS_*`, `SIMULATE_PAYMENT=false`, `SEED_DEMO_DATA=false`.

## WebSocket Endpoints
- `/ws/console?ticket=<consoleTicket>`: Serial Terminal WebSocket relay tới Proxmox `termproxy` cho người dùng (`xterm.js`).
- `/ws/admin/nodes?nodeId=<uuid>&token=<jwt>`: Stream telemetry Node Proxmox thời gian thực (mỗi 2s) cho trang chi tiết Node Admin.

## Chưa làm / mở rộng giai đoạn sau
- Tích hợp cổng thanh toán thật (PayOS/SePay/Casso) — hiện có webhook chuẩn chung + giả lập
- Email nhắc gia hạn, xác thực email OTP, refresh token, audit log
- Proxmox thật cho LXC / NAT port-forwarding
