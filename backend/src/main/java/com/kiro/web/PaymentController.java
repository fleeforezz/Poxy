package com.kiro.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kiro.common.ApiException;
import com.kiro.config.KiroProperties;
import com.kiro.domain.PurchaseOrder;
import com.kiro.repo.Repositories.OrderRepository;
import com.kiro.security.AuthUser;
import com.kiro.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "4. Payment (webhook & giả lập)")
public class PaymentController {
    private final PaymentService payments;
    private final OrderRepository orders;
    private final KiroProperties props;
    private final ObjectMapper mapper;

    public PaymentController(PaymentService payments, OrderRepository orders, KiroProperties props,
                             ObjectMapper mapper) {
        this.payments = payments;
        this.orders = orders;
        this.props = props;
        this.mapper = mapper;
    }

    @Operation(summary = "Webhook từ cổng thanh toán",
            description = "Header `X-Signature` = HMAC-SHA256 (hex) của **raw body** với `kiro.payment.webhook-secret`.\n\n"
                    + "Body: `{\"gatewayTxId\":\"TX123\",\"orderCode\":\"KIROABCD1234\",\"amount\":60000}`.\n\n"
                    + "Idempotent theo `gatewayTxId`. Khi tích hợp PayOS/SePay/Casso, thay phần parse/verify ở đây "
                    + "theo định dạng của cổng đó. Để test nhanh qua Swagger hãy dùng endpoint giả lập bên dưới.")
    @SecurityRequirements
    @PostMapping(value = "/webhooks/payment", consumes = "application/json")
    public Map<String, Object> webhook(@RequestHeader(value = "X-Signature", required = false) String signature,
                                       @RequestBody String raw) {
        if (signature == null || !validSignature(raw, signature)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Chữ ký không hợp lệ");
        }
        JsonNode n;
        try {
            n = mapper.readTree(raw);
        } catch (Exception e) {
            throw ApiException.badRequest("Body JSON không hợp lệ");
        }
        String txId = n.path("gatewayTxId").asText(null);
        String code = n.path("orderCode").asText(null);
        if (txId == null || code == null || !n.path("amount").canConvertToLong()) {
            throw ApiException.badRequest("Thiếu gatewayTxId, orderCode hoặc amount");
        }
        PaymentService.Result result;
        try {
            result = payments.handle("WEBHOOK", txId, code, n.path("amount").asLong(), raw);
        } catch (DataIntegrityViolationException dup) {
            result = PaymentService.Result.DUPLICATE; // webhook song song cùng gatewayTxId
        }
        return Map.of("success", true, "result", result.name());
    }

    @Operation(summary = "[DEV] Giả lập thanh toán thành công cho đơn của tôi",
            description = "Chỉ dùng để test (tắt bằng `kiro.dev.simulate-payment-enabled=false`). "
                    + "Chuyển đúng số tiền của đơn → hệ thống cấp VPS như khi nhận webhook thật.")
    @PostMapping("/dev/orders/{id}/simulate-payment")
    public Map<String, Object> simulate(@AuthenticationPrincipal AuthUser user, @PathVariable UUID id) {
        if (!props.dev().simulatePaymentEnabled()) {
            throw ApiException.notFound("Not found");
        }
        PurchaseOrder o = orders.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn hàng"));
        if (!o.getUserId().equals(user.id()) && !user.isAdmin()) {
            throw ApiException.notFound("Không tìm thấy đơn hàng");
        }
        PaymentService.Result r = payments.handle("SIMULATED", "SIM-" + UUID.randomUUID(), o.getOrderCode(),
                o.getTotalAmount(), "{\"simulated\":true}");
        return Map.of("success", true, "result", r.name());
    }

    private boolean validSignature(String raw, String signature) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(props.payment().webhookSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal(raw.getBytes(StandardCharsets.UTF_8));
            byte[] given = HexFormat.of().parseHex(signature.trim().toLowerCase());
            return MessageDigest.isEqual(expected, given);
        } catch (Exception e) {
            return false;
        }
    }
}
