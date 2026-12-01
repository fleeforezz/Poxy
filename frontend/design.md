# Poxy — Design System (design.md)

Tài liệu này là **nguồn sự thật duy nhất** về giao diện. Dùng cho cả dev và công cụ sinh UI (Stitch). Khi sinh UI, hãy luôn đính kèm file này cùng [screens.md](./screens.md).

## 1. Tổng quan sản phẩm
- **Poxy**: nền tảng thuê VPS giá rẻ cho **sinh viên** Việt Nam. Thanh toán trước bằng chuyển khoản QR (VietQR), VPS được cấp tự động.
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
| `primary-500` | `#6366F1` | Nút chính, link, focus ring, mục sidebar đang chọn |
| `primary-600` | `#4F46E5` | Hover nút chính |
| `primary-700` | `#4338CA` | Active/pressed |
| `primary-50` | `#EEF2FF` | Nền nhẹ của khối nổi bật (light mode) |
| `accent-400` | `#22D3EE` | Điểm nhấn phụ, biểu đồ, highlight "Giá sinh viên" |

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
| `bg-app` | `#F8FAFC` | `#0B1020` |
| `bg-surface` (card) | `#FFFFFF` | `#131A2E` |
| `bg-elevated` (modal/dropdown) | `#FFFFFF` | `#1A2340` |
| `border` | `#E2E8F0` | `#26304F` |
| `text-primary` | `#0F172A` | `#E6EAF5` |
| `text-secondary` | `#475569` | `#9AA6C4` |
| `text-muted` | `#94A3B8` | `#6B7799` |

- Hỗ trợ **Light & Dark mode**, mặc định theo hệ thống, có nút chuyển.
- Độ tương phản chữ/nền tối thiểu **WCAG AA (4.5:1)**.

## 4. Typography
- **Font chữ:** `Inter` (UI), `JetBrains Mono` (IP, mật khẩu, lệnh SSH, mã đơn hàng, log).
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

## 5. Khoảng cách, bo góc, đổ bóng
- **Lưới spacing 4px:** 4, 8, 12, 16, 24, 32, 48, 64.
- **Bo góc:** input/nút `8px`, card `12px`, modal `16px`, badge `999px`.
- **Đổ bóng (light):** card `0 1px 2px rgba(15,23,42,.06)`; modal `0 20px 50px rgba(15,23,42,.18)`. Dark mode ưu tiên viền thay vì bóng.
- **Container tối đa:** 1200px (landing), dashboard full-width với sidebar 248px.
- **Breakpoints:** `sm 640`, `md 768`, `lg 1024`, `xl 1280`.

## 6. Thành phần (Components)

### Nút
- **Primary** (nền `primary-500`, chữ trắng), **Secondary** (viền + nền trong suốt), **Ghost** (chỉ chữ), **Danger** (nền `danger-500`).
- Cao 40px (mặc định), 32px (nhỏ), 48px (lớn, CTA). Có trạng thái loading (spinner, vô hiệu hóa) và disabled.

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
- Bộ icon: **Lucide** (nét 1.5–2px, bo tròn). Logo: chữ "Poxy" + biểu tượng khối server cách điệu, màu `primary-500`.
- Minh họa: phong cách phẳng, tối giản, tông tím–xanh; hero landing có mockup terminal/dashboard.

## 9. Chuyển động
- Thời lượng 150–200ms, easing `ease-out`. Hiệu ứng: fade/slide nhẹ cho modal & toast, spinner cho trạng thái chờ. Tôn trọng `prefers-reduced-motion`.

## 10. Khả năng truy cập (A11y)
- Điều hướng bàn phím đầy đủ, focus ring luôn hiển thị, `aria-label` cho nút chỉ có icon, badge luôn có chữ, modal bẫy focus, hình QR có `alt` và kèm thông tin chuyển khoản dạng chữ.

## 11. Giọng điệu nội dung (Microcopy)
- Xưng hô: "bạn". Câu ngắn, rõ, thân thiện. Ví dụ: "Chưa có VPS nào. Thuê máy đầu tiên của bạn chỉ từ 30.000 ₫/tháng."
- Lỗi nên nói rõ cách xử lý: "Hết IP cho gói này. Vui lòng thử gói khác hoặc quay lại sau."
- Cảnh báo nguy hiểm: "Cài lại OS sẽ xóa **toàn bộ dữ liệu** trên VPS. Hành động này không thể hoàn tác."
