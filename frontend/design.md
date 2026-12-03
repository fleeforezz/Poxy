# Kiro — Design System (design.md)

Tài liệu này là **nguồn sự thật duy nhất** về giao diện. Dùng cho cả dev và công cụ sinh UI. Khi sinh UI, hãy luôn đính kèm file này cùng [screens.md](./screens.md).

## 1. Tổng quan sản phẩm
- **Kiro**: nền tảng thuê VPS giá rẻ cho **sinh viên** Việt Nam. Thanh toán trước bằng chuyển khoản QR (VietQR), VPS được cấp tự động.
- **Người dùng chính:** sinh viên 18–24 tuổi, quen công nghệ ở mức cơ bản, nhạy cảm về giá, hay thao tác nhầm (khóa SSH, hỏng OS).
- **Tính cách thương hiệu:** thân thiện, rõ ràng, đáng tin cậy, hơi "dev". Không màu mè, không thuật ngữ khó khi không cần.
- **Ngôn ngữ giao diện:** Tiếng Việt (có dấu). Thuật ngữ kỹ thuật giữ nguyên tiếng Anh (VPS, IP, SSH, Console, RAM, CPU).
- **Nền tảng:** Web responsive, ưu tiên desktop; dùng tốt trên mobile (≥ 360px).

## 2. Nguyên tắc thiết kế
1. **Rõ trạng thái:** luôn cho người dùng biết VPS đang `RUNNING`, `PROVISIONING`, `SUSPENDED`... bằng badge màu + chữ (không chỉ dựa vào màu).
2. **Giá minh bạch:** hiển thị giá/tháng, tổng tiền, % giảm sinh viên trước khi bấm thanh toán.
3. **Thao tác nguy hiểm phải xác nhận:** Cài lại OS, Tắt máy, Khóa… dùng hộp thoại xác nhận, nêu rõ hậu quả (mất dữ liệu).
4. **Cứu hộ dễ thấy:** nút **Console** và **Cài lại OS** luôn dễ tìm trong trang chi tiết VPS.
5. **Sao chép nhanh:** IP, username, password, lệnh SSH đều có nút Copy.
6. **Ít bước nhất có thể:** mua VPS tối đa 3 bước (Chọn gói → Cấu hình → Thanh toán).

## 3. Màu sắc (Design Tokens)

### Brand
| Token | Hex | Dùng cho |
| --- | --- | --- |
| `primary-400` | `#E0B452` | Chữ/icon nổi bật trên nền tối |
| `primary-500` | `#A16207` | Nút chính (light mode), link, focus ring, mục sidebar đang chọn (Deep Gold) |
| `primary-600` | `#854D0E` | Hover nút chính |
| `primary-700` | `#713F12` | Active/pressed |
| `primary-50` | `#FDF8EC` | Nền nhẹ của khối nổi bật (light mode) |
| `accent-400` | `#D4A017` | Điểm nhấn phụ, biểu đồ, highlight "Giá sinh viên" |

### Ngữ nghĩa
| Token | Hex | Dùng cho |
| --- | --- | --- |
| `success-500` | `#10B981` | RUNNING, COMPLETED, thanh toán thành công |
| `warning-500` | `#F59E0B` | PENDING_PAYMENT, PROVISIONING, sắp hết hạn |
| `danger-500` | `#EF4444` | ERROR, FAILED, SUSPENDED, thao tác nguy hiểm |
| `info-500` | `#3B82F6` | Thông báo trung tính |
| `neutral-500` | `#64748B` | STOPPED, EXPIRED, CANCELLED |

### Nền & chữ
| Token | Light | Dark |
| --- | --- | --- |
| `bg-app` | `#F5F7F7` | `#0B0E0F` |
| `bg-surface` (card) | `#FFFFFF` | `#121618` |
| `bg-elevated` (modal/dropdown) | `#FFFFFF` | `#1A2023` |
| `border` | `#DCE3E4` | `#262E32` |
| `text-primary` | `#0F172A` | `#EBF0F0` |
| `text-secondary` | `#475569` | `#9CA8AB` |
| `text-muted` | `#94A3B8` | `#6B787C` |

- Hỗ trợ **Light & Dark mode**, mặc định theo hệ thống, có nút chuyển.
- Toàn bộ màn hình dùng `bg-app` kết hợp gradient nhẹ ở góc phải trên (`--bg-app-gradient` hòa giữa `#2A6570` và `#C8A25A`).
- Độ tương phản chữ/nền tối thiểu **WCAG AA (4.5:1)**.

## 4. Typography
- **Font chữ:**
  - **Display / Editorial Headings / Pricing / Quotes:** `Playfair Display` (class `.playfair-display` trong `src/styles/globals.css`, `font-optical-sizing: auto`).
  - **UI & Body:** `Inter` (mặc định).
  - **Kỹ thuật:** `JetBrains Mono` (IP, mật khẩu, lệnh SSH, mã đơn hàng, log).
- Thang cỡ chữ (px / line-height / weight):

| Style | Size / LH | Weight | Dùng cho |
| --- | --- | --- | --- |
| Display | 48 / 56 | 700 | Tiêu đề hero landing |
| H1 | 32 / 40 | 700 | Tiêu đề trang |
| H2 | 24 / 32 | 600 | Tiêu đề section |
| H3 | 18 / 28 | 600 | Tiêu đề card |
| Body | 14 / 22 | 400 | Nội dung chung |
| Body-lg | 16 / 24 | 400 | Mô tả marketing |
| Caption | 12 / 16 | 500 | Nhãn, helper text, badge |
| Mono | 13 / 20 | 500 | Dữ liệu kỹ thuật |

## 5. Khoảng cách, bo góc, đổ bóng & Glassmorphism
- **Lưới spacing 4px:** 4, 8, 12, 16, 24, 32, 48, 64.
- **Bo góc:**
  - Nút hành động, filter pill, pagination, CTA `<Link>`: `9999px` (`rounded-full`)
  - Input / select: `8px`–`12px` (`rounded-lg` / `rounded-xl`)
  - Card & **Card selector lớn** (chọn OS, chu kỳ thanh toán, gói VPS nhiều dòng): `12px`–`16px` (`rounded-xl` / `rounded-2xl`, **không** dùng `rounded-full` để tránh méo hình)
  - Modal: `16px` (`rounded-2xl`), Floating glass `<aside>`: `24px` (`rounded-3xl`), Badge: `999px` (`rounded-full`)
- **Đổ bóng (light):** card `0 1px 2px rgba(15,23,42,.06)`; modal `0 20px 50px rgba(15,23,42,.18)`; glass surface dùng `--shadow-glass`. Dark mode ưu tiên viền kính & ánh sáng viền thay vì bóng đậm.
- **Hệ thống Glassmorphism (`src/styles/globals.css`):**
  - CSS variables (Light & Dark): `--glass-fill`, `--glass-edge`, `--shadow-glass`, `--liquid-pill-bg`, `--liquid-pill-shadow`, `--glass-hover-bg`.
  - `.fuo-glass`: lớp nền kính tuyệt đối (`position: absolute; inset: 0; border-radius: inherit; pointer-events: none; background: radial-gradient(ellipse at center, var(--glass-fill) 30%, var(--glass-edge) 100%); backdrop-filter: blur(14px) saturate(190%) brightness(1.04); box-shadow: var(--shadow-glass)`). Nội dung bên trên đặt `relative z-10`.
  - `.liquid-pill`: nền pill trượt cho mục đang active (`background: var(--liquid-pill-bg); box-shadow: var(--liquid-pill-shadow); backdrop-filter: blur(10px) saturate(160%)`) kèm vạch chỉ báo `bg-primary-500`.
  - `.glass-hover`: hiệu ứng hover kính mờ (`var(--glass-hover-bg)` + highlight viền trên) cho nút phụ, ghost, icon-button và nav-item.
- **Container tối đa:** 1200px (landing), dashboard full-width với floating sidebar `w-64` (`256px`).
- **Breakpoints:** `sm 640`, `md 768`, `lg 1024`, `xl 1280`.

## 6. Thành phần (Components)

### Nút (đồng bộ phong cách Glassmorphism & Pill của `<aside>`)
- **Component chuẩn:** `@/components/ui/Button` (`ButtonVariant`: `primary | secondary | glass | ghost | danger`, `ButtonSize`: `sm | md | lg | icon`, `loading?: boolean`).
- **Hình dáng & chuyển động:** tất cả nút hành động, nút icon, filter pill, pagination và CTA `<Link>` dùng `rounded-full`, hiệu ứng nhấn `active:scale-95` (`active:scale-90` cho icon-button), `transition-[background-color,box-shadow,transform] duration-200`.
- **Biến thể:**
  - **Primary (CTA / Hành động):** Light mode dùng nền `primary-500` (`hover:bg-primary-600`, `active:bg-primary-700`), chữ trắng; **Dark mode chuyển thành nền trắng (`dark:bg-white dark:hover:bg-slate-200`) và chữ tối (`dark:text-[#0B0E0F]`)** để nổi bật trên nền `#0B0E0F`.
  - **Selected / Active Pill (Filter, Tab, Toggle đang chọn):** giữ màu vàng đậm `bg-primary-500 text-white` ở cả Light và Dark mode để phân biệt rõ trạng thái đang chọn.
  - **Secondary:** nền kính bán trong suốt (`bg-white/60 dark:bg-white/[0.06]`), viền kính (`border-slate-200/70 dark:border-white/10`), `backdrop-blur-sm` + `.glass-hover`.
  - **Glass:** nền kính không viền (`bg-white/55 dark:bg-white/[0.07]`), `backdrop-blur-md` + `.glass-hover` (dùng cho nút trên header/toolbar).
  - **Ghost:** nền trong suốt, hover dùng `.glass-hover`.
  - **Danger:** nền `danger-500` (`hover:bg-red-600`, chữ trắng) hoặc biến thể nhẹ `text-red-500 hover:bg-red-500/10` cho thao tác phụ.
- **Kích thước:**
  - `sm`: cao `32px` (`h-8 px-3 text-xs`)
  - `md` (mặc định): cao `38px`–`40px` (`h-[38px] px-4 text-sm font-semibold`)
  - `lg` (CTA): cao `44px`–`48px` (`h-11 px-6 text-sm font-semibold`)
  - `icon`: vuông tròn `size-[38px]` (`rounded-full glass-hover`, `aria-label` bắt buộc)
- Có trạng thái `loading` (spinner + vô hiệu hóa chống bấm đúp) và `disabled`.

### Form
- Label phía trên, helper text 12px dưới input, lỗi hiển thị màu `danger-500` + icon, thông điệp bằng tiếng Việt.
- Input cao 40px, focus ring 2px `primary-500`. Có nút hiện/ẩn mật khẩu.

### Badge trạng thái
| Giá trị | Nhãn hiển thị | Màu |
| --- | --- | --- |
| VPS `RUNNING` | Đang chạy | success |
| VPS `STOPPED` | Đã tắt | neutral |
| VPS `PROVISIONING` | Đang khởi tạo | warning (có spinner) |
| VPS `SUSPENDED` | Tạm khóa (hết hạn) | danger |
| VPS `ERROR` | Lỗi | danger |
| Đơn `PENDING_PAYMENT` | Chờ thanh toán | warning |
| Đơn `PAID` / `PROVISIONING` | Đang xử lý | warning |
| Đơn `COMPLETED` | Hoàn tất | success |
| Đơn `EXPIRED` / `CANCELLED` | Hết hạn / Đã hủy | neutral |
| Đơn `FAILED` | Thất bại | danger |

### Card gói VPS (Pricing card)
- Tên gói, giá/tháng (lớn), giá gạch + nhãn "−20% sinh viên" nếu có, danh sách: vCPU, RAM, SSD, Băng thông, loại (KVM/NAT), số IP còn trống ("Còn 7 máy"/"Hết hàng"), nút "Thuê ngay". Gói nổi bật có viền `primary-500` + ribbon "Phổ biến".

### Bảng dữ liệu
- Header cố định, hover dòng, sắp xếp cột, phân trang, trạng thái rỗng có minh họa + CTA, skeleton khi tải. Trên mobile chuyển thành danh sách card.

### Khác
- **Toast** (góc phải dưới, tự tắt 4s), **Modal xác nhận**, **Tabs**, **Stepper** (checkout), **Copy-field** (giá trị mono + nút copy), **Countdown** (đếm ngược hạn thanh toán), **Progress bar** (CPU/RAM/Disk), **Empty state**, **Skeleton**, **Sidebar** (thu gọn được), **Breadcrumb**.

## 7. Biểu đồ & dữ liệu
- Thư viện đề xuất: Recharts. Dùng màu `primary-500`, `accent-400`. Metrics CPU %, RAM, mạng in/out; tự làm mới mỗi 10s.
- Định dạng: tiền `60.000 ₫` (dấu chấm ngăn cách, ký hiệu ₫ sau số); ngày `dd/MM/yyyy HH:mm` (múi giờ Asia/Ho_Chi_Minh); dung lượng `1,0 GB`.

## 8. Icon & hình ảnh
- **Bộ icon:** **Lucide** (nét 1.5–2px, bo tròn).
- **Logo & Favicon (`public/images/logos/`):** Sử dụng bộ SVG thiết kế (`16x16.svg`, `32x32.svg`, `64x64.svg`, `128x128.svg`) cho favicon (`index.html`), header (`PublicLayout`), sidebar (`DashboardLayout`) và trang đăng nhập (`LoginPage`).
- **Header trang chủ:** Trong suốt hoàn toàn ở đầu trang (`/`) trên ảnh nền Hero, tự động chuyển sang thanh pill `.fuo-glass` khi cuộn (`window.scrollY > 40`).

## 9. Chuyển động (Framer Motion)
- Sử dụng **`framer-motion`** bọc toàn cục bởi `<MotionConfig reducedMotion="user">` trong `App.tsx` để tôn trọng `prefers-reduced-motion`.
- Các primitive tái sử dụng đặt tại `src/components/ui/Motion.tsx` (`FadeIn`, `StaggerGrid`, `StaggerItem`, `EditorialPageHeader`), dùng easing `[0.22, 1, 0.36, 1]` cho chuyển trang, modal (`AnimatePresence`), toast, accordion FAQ và tab pill (`layoutId`).

## 10. Khả năng truy cập (A11y)
- Điều hướng bàn phím đầy đủ, focus ring luôn hiển thị, `aria-label` cho nút chỉ có icon, badge luôn có chữ, modal bẫy focus, hình QR có `alt` và kèm thông tin chuyển khoản dạng chữ.

## 11. Giọng điệu nội dung (Microcopy)
- Xưng hô: "bạn". Câu ngắn, rõ, thân thiện. Ví dụ: "Chưa có VPS nào. Thuê máy đầu tiên của bạn chỉ từ 30.000 ₫/tháng."
- Lỗi nên nói rõ cách xử lý: "Hết IP cho gói này. Vui lòng thử gói khác hoặc quay lại sau."
- Cảnh báo nguy hiểm: "Cài lại OS sẽ xóa **toàn bộ dữ liệu** trên VPS. Hành động này không thể hoàn tác."
