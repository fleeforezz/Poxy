# Kiro — Nền tảng Thuê Cloud VPS cho Sinh viên

Nền tảng cho thuê Cloud VPS tối ưu chi phí cho sinh viên Việt Nam, sử dụng **Proxmox VE** làm hạ tầng ảo hóa, thanh toán trước **theo từng đơn hàng** qua **VietQR** (Pay-per-order) và cung cấp giao diện quản trị trực quan kèm **Web Console (`xterm.js`)** cùng **giám sát Node Proxmox thời gian thực qua WebSocket**.

---

## 1. Công nghệ sử dụng (Tech Stack)

- **Frontend (`frontend/`)**: Vite 5 + React 18 + TypeScript (`strict: true`), Tailwind CSS, Framer Motion, TanStack Query v5, Zustand, React Hook Form + Zod, Lucide Icons, `@xterm/xterm`.
- **Backend (`backend/`)**: Spring Boot 3 (Java 21), Spring Security (JWT Bearer), Spring WebSocket, Spring Data JPA + Flyway.
- **Database & Cache**: PostgreSQL + Redis.
- **Ảo hóa**: Proxmox VE REST API + Cloud-Init + Serial Terminal (`termproxy` WebSocket relay `/ws/console`) + Live Node Telemetry (`/ws/admin/nodes`).
- **Thanh toán**: VietQR động + Webhook đối soát tự động (hỗ trợ chế độ giả lập khi dev).

---

## 2. Tính năng nổi bật

### Cổng công khai & Sinh viên (`/`, `/pricing`, `/features`, `/guide`, `/use-cases`, `/app/*`)
- **Giao diện Editorial Glassmorphism & Framer Motion**: Header trong suốt ở đầu trang chủ (`/`) và thu gọn thành `.fuo-glass` pill khi cuộn, thanh điều hướng `.liquid-pill`, tìm kiếm nhanh (`Ctrl + K` / `/`), tiêu đề `.playfair-display` (`Playfair Display`), chuyển động mượt mà với `framer-motion`, hỗ trợ Light/Dark mode (tông vàng đậm `#A16207` / `#E0B452` + nền tối `#0B0E0F`).
- **Ưu đãi sinh viên (`.edu.vn`)**: Tự động giảm 20% cho đơn thuê mới và mọi chu kỳ gia hạn.
- **Thuê VPS 3 bước**: Chọn gói (KVM Dedicated IPv4 / NAT VPS) → Chọn hệ điều hành, Hostname, Chu kỳ (1/3/6/12 tháng), SSH Public Key → Quét VietQR kích hoạt tự động (~60s).
- **Quản trị VPS**: Bật/Tắt/Khởi động lại, đổi mật khẩu root (qua QEMU Guest Agent), cài lại OS, gia hạn dịch vụ và **Web Console (`xterm.js`) tự động kết nối & auto-reconnect qua WebSocket**.
- **Hồ sơ & Ảnh đại diện**: Tải ảnh avatar từ máy (tự động nén WebP/JPEG 256×256) hoặc dán URL qua `PATCH /api/v1/auth/me`.

### Cổng Quản trị Admin (`/admin/*`)
- **Quản lý Node Proxmox (`/admin/nodes` & `/admin/nodes/:id`)**:
  - Bảng Node có **kéo giãn độ rộng cột (resizable columns)**, chấm trạng thái **kết nối thời gian thực** (xanh lá nhấp nháy / đỏ / vàng) và **popup thao tác 3 chấm (`⋮`)**.
  - Trang **Chi tiết Node Proxmox** tích hợp **WebSocket thời gian thực (`/ws/admin/nodes`)** cập nhật trực tiếp CPU %, IO Delay %, RAM, Rootfs Storage, Uptime, Load Average (`1m/5m/15m`), danh sách VM và nhật ký tác vụ.
- **Quản lý hạ tầng & đơn hàng**: Node, Gói VPS, OS Templates, Pool IP, Đơn hàng, Giao dịch thanh toán, VPS và Provisioning Jobs.

---

## 3. Hướng dẫn chạy dự án (Local Dev)

### Bước 1: Bật PostgreSQL & Redis
```bash
docker compose up -d
```

### Bước 2: Chạy Backend (Spring Boot)
```bash
cd backend
mvn spring-boot:run
```
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Mặc định `kiro.proxmox.mock=true` để test đầy đủ luồng không cần Proxmox thật. Để dùng Proxmox thật, đặt `PROXMOX_MOCK=false` (xem thêm [backend/README.md](./backend/README.md)).

### Bước 3: Chạy Frontend (Vite + React)
```bash
cd frontend
npm install
npm run dev
```
- Mở `http://localhost:5173`. Tài khoản Admin seed mặc định (khi `SEED_DEMO_DATA=true`): `admin@kiro.local` / `Admin@12345`.

---

## 4. Lưu ý cấu hình Proxmox VE (Production / Real Node)

1. **Quyền Proxmox API Token** (Datacenter → Permissions):
   ```text
   VM.Allocate, VM.Clone, VM.Config.*, VM.PowerMgmt, VM.Console, VM.GuestAgent.Unrestricted, Sys.Audit
   ```
   *(Thiếu `VM.GuestAgent.Unrestricted` sẽ báo `403` khi dùng tính năng Đổi mật khẩu root).*
2. **OS Template KVM**:
   - Cài và bật `qemu-guest-agent` trong template (`sudo apt install -y qemu-guest-agent && sudo systemctl enable --now qemu-guest-agent`).
   - Bật Serial Console để dùng Web Console (`xterm.js`):
     ```bash
     sudo systemctl enable --now serial-getty@ttyS0.service
     ```

---

## 5. Tài liệu chi tiết trong dự án

| Tài liệu | Nội dung |
| --- | --- |
| [backend/README.md](./backend/README.md) | Hướng dẫn chạy backend, biến môi trường, kịch bản test Swagger & Webhook HMAC |
| [frontend/design.md](./frontend/design.md) | Hệ thống Design Tokens (màu sắc, typography, glassmorphism, pill button) |
| [frontend/rule.md](./frontend/rule.md) | Quy tắc phát triển Frontend (TypeScript strict, API hooks, 4 trạng thái UI) |
| [frontend/screens.md](./frontend/screens.md) | Đặc tả các màn hình Frontend |
| [docs/01-architecture.md](./docs/01-architecture.md) | Kiến trúc hệ thống & hạ tầng |
| [docs/02-database-schema.md](./docs/02-database-schema.md) | Thiết kế cơ sở dữ liệu PostgreSQL & Redis |
| [docs/03-flows-and-proxmox.md](./docs/03-flows-and-proxmox.md) | Luồng nghiệp vụ & tích hợp Proxmox |
| [docs/04-api-and-roadmap.md](./docs/04-api-and-roadmap.md) | Đặc tả REST/WebSocket API & lộ trình |
