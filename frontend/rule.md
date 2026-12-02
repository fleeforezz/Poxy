# Poxy Frontend — Quy tắc phát triển (rule.md)

Áp dụng cho mọi code frontend (kể cả code sinh bởi AI/Stitch). Xem thêm [design.md](./design.md) và [screens.md](./screens.md).

## 1. Công nghệ bắt buộc
| Hạng mục | Lựa chọn |
| --- | --- |
| Build | **Vite** + **React 18** + **TypeScript** (`strict: true`) |
| Routing | React Router v6 (data router) |
| Server state | **TanStack Query v5** |
| Client state | **Zustand** (chỉ cho auth + UI toàn cục) |
| Form & validate | **React Hook Form** + **Zod** |
| Style | **Tailwind CSS** + design tokens trong `design.md` (khai báo ở `tailwind.config.ts` / CSS variables) |
| UI primitives | **shadcn/ui** (Radix) + icon **lucide-react** |
| HTTP | **Axios** (một instance duy nhất) |
| Biểu đồ | Recharts |
| Console | `@novnc/novnc` |
| Format ngày | `date-fns` |
| Test | Vitest + React Testing Library; (tùy chọn) Playwright cho luồng mua hàng |
| Lint/format | ESLint + Prettier |

Không thêm thư viện mới nếu thư viện đã có làm được việc đó.

## 2. Cấu trúc thư mục
```text
frontend/
├── design.md  rule.md  screens.md
├── index.html  vite.config.ts  tsconfig.json  tailwind.config.ts
├── .env.example                    # VITE_API_BASE_URL=http://localhost:8080
└── src/
    ├── main.tsx  App.tsx  router.tsx
    ├── api/                        # axios client + hàm gọi API theo module
    │   ├── client.ts  auth.ts  catalog.ts  orders.ts  vps.ts  admin.ts
    │   └── types.ts                # kiểu dữ liệu khớp backend
    ├── hooks/                      # useAuth, useOrders, useVps... (bọc TanStack Query)
    ├── stores/                     # auth.store.ts, ui.store.ts
    ├── components/
    │   ├── ui/                     # primitives (Button, Input, Badge, Modal...)
    │   └── shared/                 # CopyField, Countdown, StatusBadge, PlanCard, QrPaymentBox, VpsConsole...
    ├── layouts/                    # PublicLayout, DashboardLayout, AdminLayout
    ├── pages/
    │   ├── public/                 # Landing, Pricing, Login, Register
    │   ├── portal/                 # Vps list/detail, Checkout, Payment, Orders, Profile
    │   └── admin/                  # Dashboard, Nodes, Plans, OsTemplates, IpPools, Orders, Payments, Vps, Jobs
    ├── lib/                        # format.ts (tiền/ngày), cn.ts, constants.ts
    └── styles/                     # globals.css (CSS variables theo design tokens)
```
- Mỗi trang là một file trong `pages/`, **không** chứa logic gọi API trực tiếp: dùng hook trong `hooks/`.
- Component dùng lại ≥ 2 nơi mới đưa vào `components/shared`.

## 3. Quy ước code
1. **TypeScript:** cấm `any` (dùng `unknown` + thu hẹp kiểu). Mọi response API phải có kiểu trong `api/types.ts`.
2. **Đặt tên:** Component `PascalCase.tsx`; hook `useXxx.ts`; hàm/biến `camelCase`; hằng `UPPER_SNAKE_CASE`; file không phải component `kebab-case` hoặc `camelCase` nhất quán.
3. **Component:** function component + hooks, props có interface, một component một file, tối đa ~200 dòng (vượt thì tách).
4. **Không hard-code màu/spacing:** dùng token Tailwind đã khai báo từ `design.md` (`primary-500: #A16207`, `accent-400: #D4A017`, `bg-app`, `bg-surface`, `bg-elevated`, `border-border`). Cấm hex rải rác hoặc dùng lại bảng màu cũ (`#6366F1`, `#0B1020`, `#131A2E`) trong JSX.
5. **Text hiển thị:** tiếng Việt, đặt hằng/chuỗi tập trung nếu lặp lại; không nhúng chuỗi lỗi từ server mà không qua xử lý.
6. **Không `console.log`** trong code commit.
7. **Import:** dùng alias `@/` trỏ `src/`; không import chéo từ `pages` sang `pages`.

## 4. Gọi API & dữ liệu
- Base URL lấy từ `import.meta.env.VITE_API_BASE_URL`; prefix `/api/v1`.
- **Một axios instance** (`api/client.ts`) với interceptor:
  - Request: gắn `Authorization: Bearer <accessToken>`.
  - Response: `401` → xóa phiên, chuyển `/login` (kèm `redirect`); `429` → toast "Bạn thao tác quá nhanh".
- Lỗi backend có dạng `{ timestamp, status, message, fieldErrors? }`: map `fieldErrors` vào form (RHF `setError`), `message` hiển thị toast.
- **TanStack Query:** query key dạng mảng có cấu trúc (`['vps', id]`, `['orders']`); `staleTime` hợp lý; sau mutation phải `invalidateQueries` liên quan.
- **Polling:**
  - Trang thanh toán: poll `GET /orders/{id}` mỗi 3s tới khi `status` ≠ `PENDING_PAYMENT`; dừng khi rời trang.
  - VPS `PROVISIONING`: poll 3s; metrics: `refetchInterval` 10s khi tab đang hiển thị.
- **Không tin client:** mọi kiểm tra quyền thật nằm ở backend; frontend chỉ ẩn/hiện UI.

## 5. Xác thực & phân quyền
- Lưu `accessToken` trong Zustand + `sessionStorage` (hoặc `localStorage` nếu chọn "Ghi nhớ"); **không** log token.
- `ProtectedRoute` yêu cầu đăng nhập; `AdminRoute` yêu cầu `role === 'ADMIN'` (lấy từ `GET /auth/me`).
- Hết phiên → về `/login?redirect=<đường dẫn cũ>`.

## 6. Bảo mật
- Không dùng `dangerouslySetInnerHTML`. Dữ liệu từ server luôn escape mặc định.
- Mật khẩu root của VPS: hiển thị ẩn mặc định (có nút hiện) + nút copy; không lưu vào store/log, chỉ giữ trong cache query khi cần.
- Không đặt secret trong biến `VITE_*` (chúng lộ ra trình duyệt).
- URL QR VietQR lấy từ backend (`payment.qrUrl`), không tự ghép ở frontend.

## 7. Giao diện & UX
- Theo đúng [design.md](./design.md): token, component, badge trạng thái, microcopy.
- **Đồng bộ Glassmorphism & Pill Button:**
  - `<aside>` dùng floating capsule `rounded-3xl` với lớp nền `.fuo-glass` (`src/styles/globals.css`), ambient backdrop blobs và thanh active trượt `.liquid-pill`.
  - Toàn bộ nút hành động, filter pill, nút phân trang, nút icon và CTA `<Link>` dùng `rounded-full`, `.glass-hover` (với biến thể phụ/kính/icon), `active:scale-95` (`active:scale-90` cho icon-button) và `transition-[background-color,box-shadow,transform] duration-200`; nút Primary hành động (`Thuê VPS ngay`, `Đăng nhập`, `Lưu`...) chuyển thành nền trắng chữ tối ở Dark mode (`dark:bg-white dark:text-[#0B0E0F] dark:hover:bg-slate-200`), còn nút đang được user chọn (filter/tab/toggle active) giữ màu vàng đậm `bg-primary-500 text-white`.
  - Ưu tiên dùng `@/components/ui/Button` cho mọi nút mới hoặc khi refactor; phân biệt rõ với card selector lớn (OS, chu kỳ, gói) vẫn giữ `rounded-xl` / `rounded-2xl`.
- Mọi danh sách có đủ 4 trạng thái: **loading (skeleton)**, **empty**, **error (có nút Thử lại)**, **data**.
- Mọi nút gọi API: có loading + chống bấm đúp (disabled khi pending).
- Thao tác nguy hiểm (tắt máy, cài lại OS, hủy đơn): **modal xác nhận**; Cài lại OS yêu cầu gõ tên hostname để xác nhận.
- Responsive từ 360px; bảng → card trên mobile; hỗ trợ light/dark.
- A11y: label cho input, focus nhìn thấy, `aria-*` cho icon-button, modal bẫy focus.

## 8. Định dạng dữ liệu hiển thị
- Tiền: `Intl.NumberFormat('vi-VN')` + " ₫" (lưu & tính bằng số nguyên VND).
- Thời gian: backend trả ISO-8601 UTC; hiển thị theo `Asia/Ho_Chi_Minh`. Hạn thanh toán dùng đếm ngược realtime.
- Hostname hợp lệ: `^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$` (khớp backend).
- Số tháng thuê chỉ nhận: 1, 3, 6, 12.

## 9. Hiệu năng
- Lazy-load theo route (`React.lazy`) cho khu admin và trang chi tiết VPS (noVNC nặng, chỉ tải khi mở Console).
- Tránh render lại không cần thiết: memo hóa phần tử bảng lớn; không tạo hàm/obj mới trong vòng lặp nặng.
- Ảnh/minh họa dùng SVG hoặc WebP.

## 10. Kiểm thử & chất lượng
- Trước khi commit: `npm run lint`, `npm run typecheck`, `npm run test` phải sạch.
- Bắt buộc có test cho: hàm format tiền/ngày, schema Zod (hostname, đăng ký), `StatusBadge`, luồng checkout (mock API).
- Mỗi PR nhỏ, một mục đích; mô tả có ảnh chụp màn hình cho thay đổi UI.

## 11. Git & commit
- Nhánh: `feat/<tên>`, `fix/<tên>`. Commit theo Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`...).
- Không commit `.env`, `node_modules`, `dist`.

## 12. Khi dùng AI / Stitch sinh code
1. Luôn đọc `design.md` + `screens.md` trước khi tạo UI.
2. Mã sinh ra phải tuân thủ rule này (TypeScript strict, token màu, cấu trúc thư mục); tái sử dụng `@/components/ui/Button` và các class `.fuo-glass`, `.liquid-pill`, `.glass-hover` trong `src/styles/globals.css`, không tự tạo nút `rounded-lg` hay thư viện mới ngoài bảng ở mục 1.
3. UI sinh từ Stitch chỉ là **khung giao diện**: phải thay dữ liệu mẫu bằng dữ liệu thật qua hook API, bổ sung đủ 4 trạng thái (loading/empty/error/data) và xử lý lỗi.
4. Dữ liệu mẫu chỉ dùng cho prototype, không giữ lại trong code chính thức.
