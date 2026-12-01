# 03. Luồng nghiệp vụ & Tích hợp Proxmox VE

## 1. Luồng Đặt hàng & Thanh toán trước theo từng đơn (Pay-per-Order)

Hệ thống bắt buộc **thanh toán thành công trước khi tạo hoặc gia hạn VPS**. Để tránh tình trạng khách tạo đơn ảo làm cạn kiệt IP hoặc 2 khách thanh toán cùng lúc cho 1 IP cuối cùng, áp dụng cơ chế **giữ chỗ IP ngắn hạn (15 phút)**.

```mermaid
sequenceDiagram
    actor User as Sinh viên (React)
    participant API as Spring Boot API
    participant DB as PostgreSQL
    participant RD as Redis
    participant GW as Cổng thanh toán (VietQR)
    participant WK as Provisioning Worker

    User->>API: POST /api/v1/orders (planId, osId, hostname, months)
    API->>RD: Kiểm tra Rate Limit (tối đa N đơn PENDING/user)
    API->>DB: BEGIN TX: SELECT ip_pools WHERE status='AVAILABLE' FOR UPDATE SKIP LOCKED
    API->>DB: Cập nhật IP -> RESERVED (reserved_until = now + 15m), tạo Order PENDING_PAYMENT
    API->>GW: Tạo link/mã VietQR (orderCode, totalAmount)
    API-->>User: Trả về Order + QR Code + paymentExpiresAt

    User->>GW: Quét QR chuyển khoản đúng nội dung orderCode
    GW->>API: POST /api/v1/webhooks/payment (chữ ký HMAC + gatewayTxId + amount)
    API->>API: Xác thực HMAC & đối chiếu totalAmount
    API->>DB: BEGIN TX: Insert payment_transactions (UNIQUE gateway_tx_id)
    API->>DB: Update Order (PENDING_PAYMENT -> PAID), IP (RESERVED -> ASSIGNED)
    API->>DB: Tạo vps_instances (PROVISIONING) & provisioning_jobs (QUEUED)
    API->>RD: XADD stream poxy:provisioning:jobs
    API-->>GW: 200 OK

    WK->>RD: Đọc job từ stream
    WK->>WK: Gọi Proxmox API tạo & khởi động VPS
    WK->>DB: Cập nhật vps_instances -> RUNNING, Order -> COMPLETED
```

### Quy tắc xử lý các trường hợp biên (Edge Cases)
* **Webhook bắn trùng (Duplicate Webhook):** Ràng buộc `UNIQUE` trên `payment_transactions.gateway_tx_id` và câu lệnh cập nhật có điều kiện `UPDATE orders SET status = 'PAID' WHERE id = :id AND status = 'PENDING_PAYMENT'` đảm bảo không bao giờ tạo trùng 2 VPS cho 1 đơn hàng.
* **Khách chuyển sai số tiền (Thiếu/Thừa):** Lưu giao dịch với trạng thái `MISMATCH_AMOUNT`, **không** tự động kích hoạt VPS, đồng thời bắn thông báo cho Admin kiểm tra xử lý/hoàn tiền.
* **Đơn quá hạn 15 phút chưa thanh toán:** Scheduler chạy mỗi phút quét các đơn `PENDING_PAYMENT` có `payment_expires_at < now()`, chuyển trạng thái đơn sang `EXPIRED` và giải phóng IP từ `RESERVED` về `AVAILABLE`.
* **Khách chuyển tiền muộn sau khi đơn đã `EXPIRED`:** Nếu đơn đã hết hạn và IP đã bị nhả, ghi nhận giao dịch cần Admin đối soát (hoặc tự cấp IP khác nếu còn trống và ghi log).

---

## 2. Luồng Tích hợp Proxmox API (Provisioning Worker)

Mọi request tới Proxmox sử dụng Header:
```http
Authorization: PVEAPIToken=poxy-api@pve!backend=<TOKEN_SECRET>
```

### 2.1. Quy trình tạo mới KVM VPS (`CREATE_VPS`)
1. **Sinh VMID an toàn:** Lấy `GET /cluster/nextid` từ Proxmox kết hợp Redis lock (`lock:vmid:{nodeId}`) để tránh 2 worker lấy trùng VMID.
2. **Clone từ Template:**
   - `POST /nodes/{node}/qemu/{templateVmid}/clone`
   - Tham số: `newid={vmid}`, `name={hostname}`, `full=1` (hoặc `full=0` nếu dùng thin-lvm/zfs linked clone), `storage={defaultStorage}`.
   - Kết quả trả về một chuỗi **UPID** (vd: `UPID:pve-hn-01:...`).
3. **Chờ tác vụ Proxmox hoàn tất (Poll UPID):**
   - Worker lặp kiểm tra `GET /nodes/{node}/tasks/{upid}/status` mỗi 2 giây (timeout 3–5 phút) cho tới khi `status == "stopped"` và `exitstatus == "OK"`.
4. **Cấu hình tài nguyên & Cloud-Init:**
   - Resize ổ cứng: `PUT /nodes/{node}/qemu/{vmid}/resize` (`disk=scsi0`, `size={diskGb}G`).
   - Cấu hình phần cứng & mạng: `POST /nodes/{node}/qemu/{vmid}/config`
     - `cores`: `{vcpu}`
     - `memory`: `{ramMb}`
     - `net0`: `virtio,bridge={bridge},firewall=1,rate={bandwidthMBps}` *(chú ý Proxmox dùng đơn vị MB/s cho `rate`, ví dụ 100 Mbps ≈ `12.5`)*
     - `ciuser`: `{defaultUser}` (vd: `root` hoặc `ubuntu`)
     - `cipassword`: mật khẩu ngẫu nhiên mạnh
     - `sshkeys`: URL-encoded SSH public key (nếu khách có nhập)
     - `ipconfig0`: `ip={ip}/{cidr},gw={gateway}`
     - `nameserver`: `1.1.1.1 8.8.8.8`
     - `onboot`: `1`
5. **Khởi động VM:**
   - `POST /nodes/{node}/qemu/{vmid}/status/start` -> Poll UPID.
   - Cập nhật DB: `vps_instances.status = 'RUNNING'`, `expires_at = now + months`, `orders.status = 'COMPLETED'`.

*(Với **LXC Container**, API endpoint chuyển từ `/qemu/...` sang `/lxc/...` với `POST /nodes/{node}/lxc` truyền trực tiếp `ostemplate`, `rootfs`, `password`, `net0`).*

### 2.2. Các thao tác tự phục vụ trên Web Dashboard
* **Start / Stop / Reboot / Shutdown:** Gọi trực tiếp `/nodes/{node}/qemu/{vmid}/status/{action}` (có Rate Limit trên Redis để khách không bấm liên tục).
* **Đổi mật khẩu root (`RESET_PASSWORD`):** Gọi `POST .../config` cập nhật `cipassword` mới -> Reboot VM (hoặc dùng `qemu-guest-agent` API `POST .../agent/set-user-password` để đổi trực tiếp không cần reboot).
* **Cài lại OS (`REINSTALL_OS`):**
  1. Stop VM & Xóa VM cũ (`DELETE /nodes/{node}/qemu/{vmid}?purge=1`).
  2. Giữ nguyên `ip_pool_id` và `expires_at` của `vps_instances`.
  3. Chạy lại quy trình Clone từ `os_template_id` mới -> Gán lại cấu hình & IP cũ -> Start VM -> Cập nhật `vmid` mới vào DB.

---

## 3. Luồng nhúng màn hình Console (noVNC WebSocket Proxy)

Không để trình duyệt gọi thẳng tới Proxmox cổng `8006`. Sử dụng **Spring Boot WebSocket Proxy** kết hợp vé 1 lần lưu trên Redis:

```mermaid
sequenceDiagram
    actor User as Browser (@novnc/novnc)
    participant API as Spring Boot REST
    participant RD as Redis
    participant WS as Spring Boot WS Proxy
    participant PVE as Proxmox (:8006)

    User->>API: POST /api/v1/vps/{vpsId}/console-ticket (JWT)
    API->>API: Kiểm tra quyền sở hữu VPS & status != SUSPENDED
    API->>PVE: POST /nodes/{node}/qemu/{vmid}/vncproxy (websocket=1)
    PVE-->>API: Trả về {ticket, port}
    API->>RD: SET console:ticket:{uuid} = {node, vmid, ticket, port} (TTL 30s)
    API-->>User: Trả về {wsTicket: uuid}

    User->>WS: Kết nối WSS /ws/console?ticket={uuid}
    WS->>RD: GETDEL console:ticket:{uuid} (chỉ dùng 1 lần)
    WS->>PVE: Mở WSS /nodes/{node}/qemu/{vmid}/vncwebsocket?port={port}&vncticket={encoded}
    Note over User,PVE: Spring Boot chuyển tiếp (relay) binary frame 2 chiều
```

---

## 4. Luồng Gia hạn & Vòng đời tự động (Lifecycle Scheduler)

### 4.1. Gia hạn theo đơn hàng (`RENEW_VPS`)
1. Khách bấm **Gia hạn** trên VPS -> Chọn số tháng (`1`, `3`, `6`...) -> Tạo đơn `RENEW_VPS` với `target_vps_id`.
2. Sau khi thanh toán thành công:
   - Nếu VPS chưa hết hạn (`expires_at > now`): `new_expires_at = expires_at + months`.
   - Nếu VPS đang ở trạng thái `SUSPENDED`: `new_expires_at = now + months`, đồng thời đẩy job `UNSUSPEND_VPS` (gọi Proxmox `start` và mở trạng thái trên DB).

### 4.2. Cronjob kiểm tra hết hạn (chạy mỗi giờ, khóa bằng Redis Lock)
1. **Trước hết hạn 3 ngày & 1 ngày:** Gửi email nhắc gia hạn kèm link thanh toán nhanh.
2. **Quá hạn (`expires_at < now` và đang `RUNNING`/`STOPPED`):**
   - Chuyển DB sang `SUSPENDED`, ghi `suspended_at = now`.
   - Đẩy job `SUSPEND_VPS`: gọi Proxmox `stop` VM (khách không thể bấm Start trên web cho tới khi thanh toán gia hạn).
3. **Quá hạn lưu trữ (`status = SUSPENDED` và `suspended_at + 7 ngày < now`):**
   - Đẩy job `TERMINATE_VPS`: gọi Proxmox `DELETE /nodes/{node}/qemu/{vmid}?purge=1`.
   - Chuyển VPS sang `TERMINATED`, giải phóng `ip_pools.status = 'AVAILABLE'` để cấp cho đơn hàng mới.
