package com.poxy.service;

import com.poxy.common.ApiException;
import com.poxy.common.Randoms;
import com.poxy.config.PoxyProperties;
import com.poxy.domain.*;
import com.poxy.domain.Enums.*;
import com.poxy.dto.Dtos.*;
import com.poxy.repo.Repositories.*;
import com.poxy.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private static final Set<Integer> ALLOWED_MONTHS = Set.of(1, 3, 6, 12);
    private static final int MAX_ORDERS_PER_MINUTE = 5;

    private final OrderRepository orders;
    private final PlanRepository plans;
    private final OsTemplateRepository templates;
    private final IpPoolRepository ips;
    private final VpsRepository vpsRepo;
    private final UserRepository users;
    private final StringRedisTemplate redis;
    private final PoxyProperties props;

    @Transactional
    public OrderResponse create(AuthUser au, CreateOrderRequest req) {
        rateLimit(au.id());
        if (!ALLOWED_MONTHS.contains(req.months())) {
            throw ApiException.badRequest("months chỉ nhận 1, 3, 6 hoặc 12");
        }
        User user = users.findById(au.id())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Phiên không hợp lệ"));
        if (orders.countByUserIdAndStatus(user.getId(), OrderStatus.PENDING_PAYMENT)
                >= props.order().maxPendingPerUser()) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Bạn đang có quá nhiều đơn chờ thanh toán. Hãy thanh toán hoặc hủy bớt.");
        }

        PurchaseOrder o = new PurchaseOrder();
        o.setOrderCode(Randoms.orderCode());
        o.setUserId(user.getId());
        o.setOrderType(req.orderType());
        o.setMonths(req.months());
        o.setPaymentExpiresAt(Instant.now().plus(Duration.ofMinutes(props.order().expireMinutes())));

        Plan plan;
        IpPool reservedIp = null;
        if (req.orderType() == OrderType.RENEW_VPS) {
            if (req.targetVpsId() == null) {
                throw ApiException.badRequest("RENEW_VPS cần targetVpsId");
            }
            VpsInstance vps = vpsRepo.findByIdAndUserId(req.targetVpsId(), user.getId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy VPS"));
            if (vps.getStatus() == VpsStatus.TERMINATED || vps.getStatus() == VpsStatus.ERROR
                    || vps.getStatus() == VpsStatus.PROVISIONING) {
                throw ApiException.conflict("VPS ở trạng thái " + vps.getStatus() + " không thể gia hạn");
            }
            plan = plans.findById(vps.getPlanId()).orElseThrow();
            o.setTargetVpsId(vps.getId());
            o.setPlanId(plan.getId());
        } else {
            if (req.planId() == null || req.osTemplateId() == null || req.hostname() == null) {
                throw ApiException.badRequest("NEW_VPS cần planId, osTemplateId và hostname");
            }
            plan = plans.findById(req.planId()).filter(Plan::isActive)
                    .orElseThrow(() -> ApiException.notFound("Gói không tồn tại hoặc đã ngừng bán"));
            OsTemplate tpl = templates.findById(req.osTemplateId()).filter(OsTemplate::isActive)
                    .orElseThrow(() -> ApiException.notFound("Hệ điều hành không tồn tại"));
            if (plan.getVmType() != VmType.NAT && plan.getVmType() != tpl.getVmType()) {
                throw ApiException.badRequest("Hệ điều hành không tương thích với loại gói " + plan.getVmType());
            }
            IpType ipType = plan.getVmType() == VmType.NAT ? IpType.INTERNAL_NAT : IpType.PUBLIC_V4;
            reservedIp = ips.lockNextAvailable(ipType.name(), tpl.getNodeId())
                    .orElseThrow(() -> ApiException.conflict("Hiện đã hết IP cho gói này, vui lòng quay lại sau"));
            o.setPlanId(plan.getId());
            o.setOsTemplateId(tpl.getId());
            o.setHostname(req.hostname());
            o.setSshPublicKey(blankToNull(req.sshPublicKey()));
            o.setIpPoolId(reservedIp.getId());
        }

        long gross = plan.getPriceMonthly() * req.months();
        o.setTotalAmount(user.isStudentVerified() && plan.getStudentDiscountPct() > 0
                ? gross * (100 - plan.getStudentDiscountPct()) / 100 : gross);

        o = orders.save(o);
        if (reservedIp != null) {
            reservedIp.setStatus(IpStatus.RESERVED);
            reservedIp.setReservedOrderId(o.getId());
            reservedIp.setReservedUntil(o.getPaymentExpiresAt());
        }
        return toResponse(o);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> list(UUID userId) {
        return orders.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse get(UUID userId, UUID id) {
        return toResponse(orders.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn hàng")));
    }

    @Transactional
    public OrderResponse cancel(UUID userId, UUID id) {
        PurchaseOrder o = orders.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn hàng"));
        if (o.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw ApiException.conflict("Chỉ hủy được đơn đang chờ thanh toán");
        }
        o.setStatus(OrderStatus.CANCELLED);
        releaseReservation(o.getId());
        return toResponse(o);
    }

    /** Đơn quá hạn thanh toán → EXPIRED và nhả IP đang giữ chỗ. */
    @Transactional
    public int expirePendingOrders() {
        List<PurchaseOrder> expired = orders.findByStatusAndPaymentExpiresAtBefore(
                OrderStatus.PENDING_PAYMENT, Instant.now());
        for (PurchaseOrder o : expired) {
            o.setStatus(OrderStatus.EXPIRED);
            releaseReservation(o.getId());
        }
        if (!expired.isEmpty()) {
            log.info("Expired {} unpaid orders", expired.size());
        }
        return expired.size();
    }

    private void releaseReservation(UUID orderId) {
        for (IpPool ip : ips.findByReservedOrderId(orderId)) {
            if (ip.getStatus() == IpStatus.RESERVED) {
                ip.setStatus(IpStatus.AVAILABLE);
                ip.setReservedOrderId(null);
                ip.setReservedUntil(null);
            }
        }
    }

    private void rateLimit(UUID userId) {
        String key = "rl:order:" + userId;
        Long n = redis.opsForValue().increment(key);
        if (n != null && n == 1L) {
            redis.expire(key, Duration.ofMinutes(1));
        }
        if (n != null && n > MAX_ORDERS_PER_MINUTE) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Bạn thao tác quá nhanh, hãy thử lại sau ít phút");
        }
    }

    public OrderResponse toResponse(PurchaseOrder o) {
        String content = o.getOrderCode();
        PoxyProperties.Payment p = props.payment();
        String qr = "https://img.vietqr.io/image/" + p.bankId() + "-" + p.accountNo() + "-compact2.png?amount="
                + o.getTotalAmount() + "&addInfo=" + URLEncoder.encode(content, StandardCharsets.UTF_8)
                + "&accountName=" + URLEncoder.encode(p.accountName(), StandardCharsets.UTF_8);
        PaymentInfo info = new PaymentInfo(p.bankId(), p.accountNo(), p.accountName(), o.getTotalAmount(), content, qr);
        return new OrderResponse(o.getId(), o.getOrderCode(), o.getOrderType(), o.getStatus(), o.getPlanId(),
                o.getTargetVpsId(), o.getMonths(), o.getTotalAmount(), o.getPaymentExpiresAt(), o.getPaidAt(),
                o.getCreatedAt(), info);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
