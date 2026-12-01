# Poxy — Student VPS Rental Platform

Nền tảng cho thuê VPS hướng tới đối tượng sinh viên, sử dụng **Proxmox VE** làm hạ tầng ảo hóa, thanh toán trước **theo từng đơn hàng** (Pay-per-order) và cung cấp giao diện quản trị VPS trực quan qua web (bao gồm cả noVNC Console).

## Tech Stack

- **Frontend:** Vite + ReactJS + TypeScript
- **Backend:** Spring Boot 3.x (Java 21)
- **Database:** PostgreSQL
- **Cache & Queue:** Redis
- **Virtualization:** Proxmox VE (REST API + Cloud-Init + noVNC WebSocket)
- **Payment:** VietQR / Cổng thanh toán nội địa (PayOS / SePay / Casso)

## Chạy nhanh backend

Xem [backend/README.md](./backend/README.md). Tóm tắt: `docker compose up -d` rồi `cd backend && mvn spring-boot:run`, mở http://localhost:8080/swagger-ui.html.

## Tài liệu dự án

| STT | Tài liệu | Nội dung |
| --- | --- | --- |
| 01 | [Kiến trúc hệ thống & Hạ tầng](./docs/01-architecture.md) | Kiến trúc tổng thể, vai trò từng thành phần, cấu hình Proxmox VE, bảo mật & chống lạm dụng |
| 02 | [Thiết kế cơ sở dữ liệu](./docs/02-database-schema.md) | Mô hình dữ liệu PostgreSQL, các bảng cốt lõi, chiến lược locking & cấu trúc Redis |
| 03 | [Luồng nghiệp vụ & Tích hợp Proxmox](./docs/03-flows-and-proxmox.md) | Luồng đặt hàng/thanh toán, cấp phát VPS (Provisioning), noVNC Proxy, gia hạn & vòng đời VM |
| 04 | [Đặc tả API & Lộ trình phát triển](./docs/04-api-and-roadmap.md) | Danh sách REST/WebSocket API, cấu trúc thư mục dự án đề xuất và lộ trình triển khai MVP |
