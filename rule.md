# Kiro — Quy tắc phát triển dự án (rule.md)

Tài liệu quy tắc chung cho toàn bộ monorepo **Kiro** (`backend/` + `frontend/`).

## 1. Kiến trúc & Tech Stack
- **Backend (`backend/`):** Spring Boot 3.3.5 (Java 21, package `com.kiro`), PostgreSQL (Flyway), Redis, Spring Security JWT, Swagger (`/swagger-ui.html`).
- **Frontend (`frontend/`):** Vite + React 18 + TypeScript (`strict: true`), Tailwind CSS, Framer Motion, TanStack Query v5, Zustand, React Hook Form + Zod, Axios, Lucide Icons.
- **Quy tắc chi tiết Frontend:** xem [frontend/rule.md](./frontend/rule.md), [frontend/design.md](./frontend/design.md), [frontend/screens.md](./frontend/screens.md).

## 2. Quy tắc giao tiếp API & Nghiệp vụ
1. **Prefix API:** Mọi REST endpoint dùng `/api/v1`.
2. **Thanh toán trước theo từng đơn hàng:**
   - Đơn mua mới (`NEW_VPS`) hoặc gia hạn (`RENEW_VPS`) phải qua trạng thái `PAID` (từ Webhook hoặc Dev Simulate) mới được cấp phát / gia hạn VPS.
   - Đơn `PENDING_PAYMENT` giữ IP tối đa 15 phút rồi tự động `EXPIRED`.
3. **Định dạng lỗi thống nhất:** Backend trả `{ timestamp, status, message, fieldErrors? }`. Frontend map `fieldErrors` vào form và hiển thị `message` qua toast.
4. **Không lộ dữ liệu nhạy cảm:** Không log JWT, mật khẩu root VPS hay Proxmox token; không đặt secret vào biến môi trường `VITE_*`.
5. **Tiền tệ & thời gian:** Tiền lưu và tính bằng số nguyên VND (`long` / `number`); thời gian dùng ISO-8601 UTC ở API và format `Asia/Ho_Chi_Minh` khi hiển thị.

## 3. Quy tắc Git & Môi trường
- Không commit `node_modules/`, `target/`, `dist/`, `.env`.
- Luôn chạy `mvn test` (backend) và `npm run typecheck && npm run build` (frontend) trước khi hoàn thành tính năng.
