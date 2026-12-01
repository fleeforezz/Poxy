# Poxy — Mô tả màn hình hệ thống (screens.md)

> File này dùng để **đưa cho Stitch (hoặc công cụ sinh UI khác)**. Mỗi mục "Screen" là một prompt độc lập, có thể dán riêng. Luôn dán kèm phần **0. Bối cảnh chung** và áp dụng [design.md](./design.md).

---

## 0. Bối cảnh chung (dán kèm mọi prompt)

**Sản phẩm:** Poxy — website cho thuê VPS dành cho sinh viên Việt Nam. Người dùng đăng ký, chọn gói VPS, thanh toán trước bằng chuyển khoản QR (VietQR), hệ thống tự cấp VPS và người dùng quản lý máy qua web (bật/tắt, console, cài lại OS, gia hạn).

**Phong cách:** hiện đại, sạch, thân thiện, hơi "developer". Màu chủ đạo indigo `#6366F1`, điểm nhấn cyan `#22D3EE`, nền sáng `#F8FAFC` / nền tối `#0B1020`. Font Inter; dữ liệu kỹ thuật dùng JetBrains Mono. Bo góc 8–12px. Icon Lucide. Ngôn ngữ giao diện: **Tiếng Việt**. Responsive (desktop trước, dùng tốt trên mobile). Có Light/Dark mode.

**Layout khung:**
- *Public layout:* Navbar trên (Logo Poxy, Gói cước, Hướng dẫn, nút Đăng nhập / Đăng ký, chuyển Light/Dark) + Footer (liên hệ Discord/Zalo, Điều khoản, Chính sách hoàn tiền).
- *Dashboard layout (người dùng):* Sidebar trái 248px (Logo; mục: **Tổng quan**, **VPS của tôi**, **Thuê VPS mới**, **Đơn hàng**, **Hồ sơ**) + Topbar (breadcrumb, chuông thông báo, avatar menu: Hồ sơ / Đăng xuất). Mobile: sidebar thành drawer.
- *Admin layout:* như Dashboard nhưng sidebar có: **Tổng quan**, **Node Proxmox**, **Gói VPS**, **Hệ điều hành**, **Pool IP**, **Đơn hàng**, **Giao dịch**, **VPS**, **Tác vụ (Jobs)**; badge "ADMIN" cạnh logo.

**Trạng thái VPS (badge):** Đang chạy (xanh lá) · Đã tắt (xám) · Đang khởi tạo (vàng, spinner) · Tạm khóa (đỏ) · Lỗi (đỏ).
**Trạng thái đơn (badge):** Chờ thanh toán (vàng) · Đang xử lý (vàng) · Hoàn tất (xanh lá) · Hết hạn / Đã hủy (xám) · Thất bại (đỏ).
**Định dạng:** tiền `60.000 ₫`; ngày `dd/MM/yyyy HH:mm`; dữ liệu mẫu bằng tiếng Việt, tên hợp lý.

---

# PHẦN A — Trang công khai

## Screen A1: Landing page (`/`)
**Mục đích:** giới thiệu dịch vụ và dẫn người dùng tới đăng ký/thuê.
**Bố cục (từ trên xuống):**
1. **Hero:** tiêu đề lớn "VPS cho sinh viên. Từ 30.000 ₫/tháng.", mô tả 1–2 dòng ("Triển khai trong 1 phút, thanh toán bằng QR, console ngay trên web"), 2 nút: **Thuê ngay** (primary) và **Xem bảng giá** (secondary). Bên phải: mockup dashboard/terminal.
2. **Dải lợi ích (4 icon-card):** Cấp máy tự động ~1 phút · Thanh toán QR không cần thẻ · Console & Cài lại OS ngay trên web · Giá ưu đãi sinh viên (−20% với email .edu.vn).
3. **Bảng giá rút gọn:** 3 card gói (lấy từ API plans) + nút "Xem tất cả".
4. **Cách hoạt động (3 bước):** 1) Chọn gói & hệ điều hành → 2) Quét QR thanh toán → 3) Nhận IP/mật khẩu & dùng ngay.
5. **Dùng VPS làm gì?** lưới thẻ: Chạy đồ án web, Bot Discord/Telegram, Học Linux & Docker, Server game nhỏ.
6. **FAQ** (accordion): Thanh toán thế nào? Hết hạn thì sao? Mất dữ liệu không? Có được đào coin không?
7. **CTA cuối:** "Sẵn sàng có VPS đầu tiên?" + nút Đăng ký miễn phí.
**Trạng thái:** loading skeleton cho card gói.

## Screen A2: Bảng giá (`/pricing`)
- Tiêu đề, bộ lọc/tab loại gói: **Tất cả · KVM (IP riêng) · NAT (siêu rẻ)**; ghi chú giải thích khác biệt NAT vs KVM.
- Lưới **Pricing card** (xem design.md): tên gói, giá/tháng lớn, giá gạch + nhãn "−20% sinh viên", vCPU, RAM, SSD, băng thông, loại, số máy còn ("Còn 7 máy" / "Hết hàng" xám + nút disabled), nút **Thuê ngay**. Một gói gắn ribbon "Phổ biến".
- Bảng so sánh chi tiết bên dưới (cột = gói, hàng = thông số).
- Banner: "Dùng email .edu.vn để được giảm giá sinh viên tự động."
**Trạng thái:** loading, lỗi tải (nút Thử lại).

## Screen A3: Đăng ký (`/register`)
- Layout 2 cột: trái là form, phải là panel minh họa/lợi ích (ẩn trên mobile).
- Trường: **Họ tên**, **Email**, **Mật khẩu** (≥ 8 ký tự, nút hiện/ẩn, thanh độ mạnh), **Nhập lại mật khẩu**, checkbox **Đồng ý Điều khoản sử dụng**.
- Gợi ý dưới email: "Email .edu.vn được giảm giá sinh viên".
- Nút **Tạo tài khoản** (loading), link "Đã có tài khoản? Đăng nhập".
**Trạng thái lỗi:** email đã tồn tại (lỗi dưới trường), mật khẩu yếu, không khớp.

## Screen A4: Đăng nhập (`/login`)
- Form: Email, Mật khẩu (hiện/ẩn), checkbox "Ghi nhớ đăng nhập", nút **Đăng nhập**, link "Chưa có tài khoản? Đăng ký".
- Lỗi chung phía trên form: "Email hoặc mật khẩu không đúng". Tài khoản bị khóa: "Tài khoản đã bị khóa, vui lòng liên hệ hỗ trợ".

---

# PHẦN B — Khu vực người dùng (Dashboard layout)

## Screen B1: Tổng quan (`/app`)
- **Lời chào:** "Xin chào, Nguyễn Văn A 👋" + huy hiệu "Sinh viên" nếu đã xác thực (giá ưu đãi).
- **4 thẻ thống kê:** Số VPS đang chạy · VPS sắp hết hạn (≤ 3 ngày) · Đơn chờ thanh toán · Tổng chi tháng này.
- **Cảnh báo nổi bật (nếu có):** "VPS `web-do-an` hết hạn sau 2 ngày — Gia hạn ngay" (nút), "Bạn có 1 đơn chờ thanh toán (còn 08:12)" (nút Thanh toán tiếp).
- **Danh sách VPS rút gọn (tối đa 5):** hostname, IP, badge trạng thái, ngày hết hạn, nút nhanh Console / Gia hạn.
- **Đơn hàng gần đây (3 dòng).**
- **Trạng thái rỗng:** minh họa + "Chưa có VPS nào. Thuê máy đầu tiên của bạn" + nút **Thuê VPS mới**.

## Screen B2: VPS của tôi (`/app/vps`)
- Tiêu đề + nút **Thuê VPS mới**. Thanh lọc theo trạng thái + ô tìm theo hostname/IP.
- **Bảng** (mobile = card): Hostname (+ OS nhỏ), IP (mono, copy), Gói (vCPU/RAM/SSD), Trạng thái (badge), Hết hạn (đỏ nếu ≤ 3 ngày), Hành động (menu "⋯": Mở chi tiết, Bật/Tắt/Khởi động lại, Console, Gia hạn).
- VPS `PROVISIONING`: dòng có spinner, tự làm mới.
- Rỗng / lỗi / loading (skeleton).

## Screen B3: Thuê VPS mới — Checkout (`/app/vps/new`)
**Stepper 3 bước:** (1) Chọn gói → (2) Cấu hình → (3) Xác nhận & thanh toán. Cột phải cố định: **Tóm tắt đơn hàng**.
- **Bước 1 – Chọn gói:** lưới Pricing card (như A2), gói hết hàng bị mờ.
- **Bước 2 – Cấu hình:**
  - *Hệ điều hành:* lưới thẻ chọn một (logo + tên: Ubuntu 22.04, Debian 12...).
  - *Hostname:* input, helper "a–z, 0–9, dấu gạch ngang", validate trực tiếp.
  - *Thời hạn:* nhóm nút radio **1 · 3 · 6 · 12 tháng**.
  - *SSH public key (tùy chọn):* textarea + link hướng dẫn tạo key.
- **Bước 3 – Xác nhận:** xem lại toàn bộ cấu hình, checkbox đồng ý điều khoản, lưu ý "IP được giữ 15 phút sau khi tạo đơn", nút **Tạo đơn & thanh toán**.
- **Tóm tắt đơn (cột phải):** tên gói, thông số, OS, thời hạn, giá gốc, **giảm giá sinh viên (−20%)** màu xanh, **Tổng thanh toán** in đậm.
- Lỗi thường gặp: hết IP ("Hiện đã hết IP cho gói này…"), quá nhiều đơn chờ ("Bạn đang có quá nhiều đơn chờ thanh toán").

## Screen B4: Thanh toán đơn hàng (`/app/orders/:id/pay`)
**Mục đích:** hiển thị mã QR và tự động chuyển sang kết quả khi tiền về.
- **Cột trái – QR:** ảnh QR lớn, bên dưới **đồng hồ đếm ngược** "Còn 14:32 để thanh toán" (đổi màu cam/đỏ khi < 3 phút).
- **Cột phải – Thông tin chuyển khoản (Copy-field mỗi dòng):** Ngân hàng, Số tài khoản, Chủ tài khoản, **Số tiền**, **Nội dung chuyển khoản** (mã đơn `POXY…`, nhấn mạnh "Phải nhập đúng nội dung").
- Dòng trạng thái động: "⏳ Đang chờ thanh toán…" (spinner).
- Nút: **Tôi đã chuyển khoản** (chỉ kích hoạt kiểm tra lại), **Hủy đơn** (modal xác nhận).
- **Các trạng thái kết quả:**
  - *Thành công:* hiệu ứng tích xanh "Thanh toán thành công! Đang khởi tạo VPS…" → thanh tiến trình → tự chuyển tới chi tiết VPS khi `RUNNING`.
  - *Hết hạn:* "Đơn đã hết hạn" + nút Tạo đơn mới.
  - *Sai số tiền:* "Chúng tôi nhận được số tiền không khớp, vui lòng liên hệ hỗ trợ" + mã đơn.
  - *Khởi tạo thất bại:* "Đã xảy ra lỗi khi tạo VPS, đội ngũ sẽ xử lý và liên hệ bạn" + liên hệ hỗ trợ.

## Screen B5: Chi tiết VPS (`/app/vps/:id`)
**Header:** hostname (H1) + badge trạng thái + breadcrumb. Hàng nút nguồn: **Bật**, **Tắt**, **Khởi động lại** (disabled hợp lý theo trạng thái), nút **Console**, nút **Gia hạn**. Banner đỏ nếu `SUSPENDED`: "VPS đã bị tạm khóa do hết hạn. Gia hạn trong vòng X ngày để không bị xóa dữ liệu." (nút Gia hạn).
**Tabs:**
1. **Tổng quan**
   - Thẻ *Thông tin kết nối:* IP, Username, **Mật khẩu** (ẩn/hiện + copy), **Lệnh SSH** (`ssh ubuntu@203.0.113.15`, copy), nút **Đặt lại mật khẩu**.
   - Thẻ *Cấu hình:* gói, vCPU, RAM, SSD, băng thông, hệ điều hành, loại (KVM/NAT).
   - Thẻ *Thời hạn:* ngày hết hạn, "Còn 23 ngày", progress bar, nút Gia hạn.
2. **Giám sát:** 4 biểu đồ (CPU %, RAM dùng/tổng, Mạng vào/ra, Uptime) làm mới 10s; thẻ trạng thái hiện tại.
3. **Console:** vùng nhúng noVNC kích thước đầy đủ, thanh công cụ (Ctrl+Alt+Del, toàn màn hình, kết nối lại). Khi VPS tắt: placeholder "VPS đang tắt — Bật máy để dùng Console".
4. **Cài lại OS:** chọn hệ điều hành mới (lưới thẻ), **cảnh báo đỏ** "Toàn bộ dữ liệu sẽ bị xóa", nút **Cài lại OS** → modal yêu cầu gõ hostname để xác nhận. Sau khi xác nhận: trạng thái "Đang khởi tạo" + spinner, mật khẩu mới hiển thị khi xong.
5. **Đơn hàng:** lịch sử đơn của VPS này.
**Modal xác nhận Tắt máy / Khởi động lại:** mô tả ngắn hậu quả.
**Trạng thái đặc biệt:** `PROVISIONING` (toàn trang overlay mờ + spinner "Đang khởi tạo, thường mất ~1 phút"), `ERROR` (banner đỏ + liên hệ hỗ trợ).

## Screen B6: Gia hạn VPS (modal hoặc `/app/vps/:id/renew`)
- Tiêu đề "Gia hạn `hostname`", hiển thị hạn hiện tại → hạn mới (ngày).
- Chọn thời hạn 1 · 3 · 6 · 12 tháng (radio nút), tóm tắt giá + giảm giá sinh viên + tổng.
- Nút **Tạo đơn gia hạn** → chuyển sang màn hình thanh toán (B4).
- Ghi chú: "Nếu VPS đang bị tạm khóa, máy sẽ tự bật lại sau khi thanh toán."

## Screen B7: Đơn hàng (`/app/orders`)
- Bảng: Mã đơn (mono), Loại (Mua mới / Gia hạn), Gói, Thời hạn, Tổng tiền, Trạng thái (badge), Ngày tạo, Hành động ("Thanh toán tiếp" nếu chờ thanh toán, "Hủy", "Xem VPS").
- Bộ lọc theo trạng thái, phân trang. Rỗng: "Bạn chưa có đơn hàng nào".

## Screen B8: Hồ sơ (`/app/profile`)
- Thẻ thông tin: họ tên, email, huy hiệu "Sinh viên đã xác thực/Chưa xác thực" kèm giải thích.
- Phần Giao diện: chọn Sáng / Tối / Theo hệ thống.
- Phần Hỗ trợ: liên kết Discord/Zalo, tài liệu hướng dẫn (SSH, trỏ tên miền, cài Docker).

---

# PHẦN C — Khu vực quản trị (Admin layout, chỉ role ADMIN)

## Screen C1: Tổng quan quản trị (`/admin`)
- Thẻ số liệu: Doanh thu hôm nay/tháng, Đơn chờ thanh toán, VPS đang chạy, IP còn trống (theo loại).
- Biểu đồ doanh thu 30 ngày (đường).
- Danh sách cần xử lý: giao dịch **sai số tiền / cần kiểm tra** (cảnh báo đỏ), job **FAILED** (nút Chạy lại).

## Screen C2: Node Proxmox (`/admin/nodes`)
- Bảng: Tên, API URL, Token ID (không hiện secret), Storage, Bridge public/NAT, vCPU/RAM tối đa, Hoạt động (toggle), nút **Kiểm tra kết nối** (hiện toast "OK — phiên bản 8.2" hoặc lỗi).
- Nút **Thêm node** → modal form: Tên node, API Base URL, Token ID, Token Secret (password), Default storage, Public bridge, NAT bridge, Max vCPU, Max RAM (MB).

## Screen C3: Gói VPS (`/admin/plans`)
- Bảng: Mã, Tên, Loại (KVM/LXC/NAT), vCPU, RAM, SSD, Băng thông, Giá/tháng, % giảm sinh viên, Đang bán (toggle).
- **Thêm/Sửa gói** (modal/drawer) với validate; xem trước Pricing card bên cạnh form.

## Screen C4: Hệ điều hành (`/admin/os-templates`)
- Bảng: Tên, Slug, Loại (KVM/LXC), Node, VMID template Proxmox, User mặc định, Hoạt động (toggle). Nút **Thêm hệ điều hành** (modal).

## Screen C5: Pool IP (`/admin/ip-pools`)
- Thanh tóm tắt: tổng / còn trống / giữ chỗ / đã gán (theo loại PUBLIC_V4, INTERNAL_NAT).
- Bảng: IP, Loại, Node, CIDR, Gateway, Trạng thái (Trống/Giữ chỗ/Đã gán), VPS đang dùng. Lọc theo trạng thái.
- Nút **Thêm IP hàng loạt** → modal: Node, Loại IP, Textarea danh sách IP (mỗi dòng một IP), CIDR, Gateway; kết quả "Đã thêm X, bỏ qua Y".

## Screen C6: Đơn hàng (`/admin/orders`)
- Bảng toàn hệ thống: Mã đơn, Người dùng, Loại, Gói, Tổng tiền, Trạng thái, Ngày tạo; lọc + tìm theo mã đơn/email. Dòng mở rộng hiển thị chi tiết.

## Screen C7: Giao dịch thanh toán (`/admin/payments`)
- Bảng: Thời gian, Nhà cung cấp, Mã giao dịch cổng, Mã đơn, Số tiền, Trạng thái (Thành công xanh / **Sai số tiền** đỏ / **Cần kiểm tra** vàng). Lọc theo trạng thái, nổi bật các giao dịch cần xử lý, xem payload thô trong drawer.

## Screen C8: Quản lý VPS (`/admin/vps`)
- Bảng: Hostname, Chủ sở hữu, Node, VMID, IP, Gói, Trạng thái, Hết hạn. Hành động: **Khóa VPS** (modal xác nhận, ghi lý do vi phạm ToS), xem chi tiết.

## Screen C9: Tác vụ Jobs (`/admin/jobs`)
- Bảng 100 job gần nhất: Thời gian, Hành động (CREATE_VPS, REINSTALL_OS, SUSPEND_VPS, UNSUSPEND_VPS, TERMINATE_VPS), VPS, Trạng thái (Queued/Running/Succeeded/Failed), Số lần thử, Lỗi (rút gọn, xem đầy đủ trong drawer). Nút **Chạy lại** cho job FAILED. Tự làm mới 5s.

---

# PHẦN D — Thành phần & màn hình phụ

- **404 / Lỗi chung:** minh họa, "Không tìm thấy trang", nút về trang chủ.
- **Toast:** thành công (xanh), lỗi (đỏ), thông tin (xanh dương).
- **Modal xác nhận nguy hiểm:** tiêu đề đỏ, mô tả hậu quả, ô nhập xác nhận (khi cần), nút Hủy / Xác nhận (danger).
- **Empty state** chuẩn: minh họa + tiêu đề + mô tả + CTA.
- **Skeleton** cho bảng, card, biểu đồ.

---

# PHẦN E — Ánh xạ dữ liệu với API (để dựng form/bảng đúng trường)

| Màn hình | API chính |
| --- | --- |
| A2, B3 | `GET /api/v1/plans`, `GET /api/v1/os-templates` |
| A3, A4, B8 | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| B3, B6 | `POST /orders` (`orderType`: `NEW_VPS`/`RENEW_VPS`, `planId`, `osTemplateId`, `hostname`, `sshPublicKey`, `months`, `targetVpsId`) |
| B4 | `GET /orders/{id}` (poll 3s; `payment.qrUrl`, `bankId`, `accountNo`, `accountName`, `transferContent`, `paymentExpiresAt`), `POST /orders/{id}/cancel` |
| B1, B2, B5 | `GET /vps`, `GET /vps/{id}`, `GET /vps/{id}/metrics`, `POST /vps/{id}/power` (`start/stop/shutdown/reboot`), `POST /vps/{id}/reinstall`, `POST /vps/{id}/reset-password`, `POST /vps/{id}/console-ticket` |
| B7 | `GET /orders` |
| C2–C9 | `/admin/nodes`, `/admin/plans`, `/admin/os-templates`, `/admin/ip-pools`, `/admin/orders`, `/admin/payments`, `/admin/vps`, `/admin/provisioning-jobs` |

> Tất cả đường dẫn có prefix `/api/v1`. Swagger: `http://localhost:8080/swagger-ui.html`.
