# Kiro Frontend

Giao diện Web Portal cho dịch vụ cho thuê VPS **Kiro** (Vite + React 18 + TypeScript + Tailwind CSS + Framer Motion), kết nối trực tiếp với Spring Boot Backend (`/api/v1`).

## Yêu cầu
- Node.js 20+ (kèm `npm`)
- Backend đang chạy ở `http://localhost:8080` (xem [../backend/README.md](../backend/README.md))

## Cài đặt & chạy
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Mở trình duyệt tại **http://localhost:5173**.

## Kiểm tra build & TypeScript
```bash
npm run typecheck
npm run build
```

## Luồng test nhanh với Backend
1. Đăng ký tài khoản sinh viên (vd `sv@student.edu.vn`) tại `/register` để nhận ưu đãi −20%.
2. Vào **Thuê VPS mới** (`/app/vps/new`), chọn gói, hệ điều hành, nhập hostname và tạo đơn.
3. Ở trang **Thanh toán** (`/app/orders/:id/pay`), bấm **[DEV] Giả lập đã thanh toán** → trang tự động chuyển trạng thái từ `PENDING_PAYMENT` → `PROVISIONING` → `COMPLETED`.
4. Bấm **Mở trang quản lý VPS** để xem IP, mật khẩu khởi tạo, bật/tắt máy, cài lại OS, gia hạn hoặc xin vé Console.
5. Đăng nhập tài khoản admin (`admin@kiro.local` / `Admin@12345`) để truy cập `/admin`.
