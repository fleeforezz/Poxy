package com.poxy.web;

import com.poxy.dto.Dtos.CreateOrderRequest;
import com.poxy.dto.Dtos.OrderResponse;
import com.poxy.security.AuthUser;
import com.poxy.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/orders")
@Tag(name = "3. Orders (đơn hàng & thanh toán)")
public class OrderController {
    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    @Operation(summary = "Tạo đơn mua mới / gia hạn",
            description = "Trả về thông tin chuyển khoản + `qrUrl` (VietQR). Đơn hết hạn sau 15 phút nếu chưa thanh toán; "
                    + "IP được giữ chỗ trong thời gian đó. VPS chỉ được tạo SAU KHI thanh toán thành công.")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse create(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody CreateOrderRequest req) {
        return orders.create(user, req);
    }

    @Operation(summary = "Danh sách đơn hàng của tôi")
    @GetMapping
    public List<OrderResponse> list(@AuthenticationPrincipal AuthUser user) {
        return orders.list(user.id());
    }

    @Operation(summary = "Chi tiết đơn hàng", description = "Frontend poll endpoint này để biết đã thanh toán chưa.")
    @GetMapping("/{id}")
    public OrderResponse get(@AuthenticationPrincipal AuthUser user, @PathVariable UUID id) {
        return orders.get(user.id(), id);
    }

    @Operation(summary = "Hủy đơn đang chờ thanh toán (nhả IP giữ chỗ)")
    @PostMapping("/{id}/cancel")
    public OrderResponse cancel(@AuthenticationPrincipal AuthUser user, @PathVariable UUID id) {
        return orders.cancel(user.id(), id);
    }
}
