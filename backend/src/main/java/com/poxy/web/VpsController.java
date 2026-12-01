package com.poxy.web;

import com.poxy.dto.Dtos.*;
import com.poxy.proxmox.ProxmoxClient.VmMetrics;
import com.poxy.security.AuthUser;
import com.poxy.service.VpsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/vps")
@Tag(name = "5. VPS của tôi")
public class VpsController {
    private final VpsService vps;

    public VpsController(VpsService vps) {
        this.vps = vps;
    }

    @Operation(summary = "Danh sách VPS của tôi")
    @GetMapping
    public List<VpsResponse> list(@AuthenticationPrincipal AuthUser user) {
        return vps.list(user.id());
    }

    @Operation(summary = "Chi tiết VPS (kèm mật khẩu khởi tạo)")
    @GetMapping("/{id}")
    public VpsResponse get(@AuthenticationPrincipal AuthUser user, @PathVariable UUID id) {
        return vps.get(user.id(), id);
    }

    @Operation(summary = "Thông số CPU/RAM/mạng")
    @GetMapping("/{id}/metrics")
    public VmMetrics metrics(@AuthenticationPrincipal AuthUser user, @PathVariable UUID id) {
        return vps.metrics(user.id(), id);
    }

    @Operation(summary = "Bật / tắt / khởi động lại", description = "action: start | stop | shutdown | reboot")
    @PostMapping("/{id}/power")
    public VpsResponse power(@AuthenticationPrincipal AuthUser user, @PathVariable UUID id,
                             @Valid @RequestBody PowerRequest req) {
        return vps.power(user.id(), id, req.action());
    }

    @Operation(summary = "Cài lại hệ điều hành (xóa toàn bộ dữ liệu, giữ nguyên IP)",
            description = "Chạy bất đồng bộ: VPS chuyển PROVISIONING rồi RUNNING; xem mật khẩu mới ở chi tiết VPS.")
    @PostMapping("/{id}/reinstall")
    public VpsResponse reinstall(@AuthenticationPrincipal AuthUser user, @PathVariable UUID id,
                                 @Valid @RequestBody ReinstallRequest req) {
        return vps.reinstall(user.id(), id, req.osTemplateId());
    }

    @Operation(summary = "Đặt lại mật khẩu root/user mặc định")
    @PostMapping("/{id}/reset-password")
    public PasswordResponse resetPassword(@AuthenticationPrincipal AuthUser user, @PathVariable UUID id) {
        return vps.resetPassword(user.id(), id);
    }

    @Operation(summary = "Xin vé mở Console noVNC (hiệu lực 30 giây)",
            description = "Vé được lưu Redis. Endpoint WebSocket relay `/ws/console` sẽ được bổ sung ở giai đoạn sau.")
    @PostMapping("/{id}/console-ticket")
    public ConsoleTicketResponse consoleTicket(@AuthenticationPrincipal AuthUser user, @PathVariable UUID id) {
        return vps.consoleTicket(user.id(), id);
    }
}
