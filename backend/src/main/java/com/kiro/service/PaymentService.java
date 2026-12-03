package com.kiro.service;

import com.kiro.domain.*;
import com.kiro.domain.Enums.*;
import com.kiro.repo.Repositories.*;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PaymentService {
    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    public enum Result { PAID, DUPLICATE, UNKNOWN_ORDER, MISMATCH_AMOUNT, NEEDS_REVIEW }

    private final OrderRepository orders;
    private final PaymentTransactionRepository txRepo;
    private final IpPoolRepository ips;
    private final VpsRepository vpsRepo;
    private final ProvisioningService provisioning;

    /**
     * Xử lý biến động số dư từ cổng thanh toán. Idempotent theo gatewayTxId; khóa dòng đơn hàng để
     * tránh hai webhook song song cùng kích hoạt một đơn.
     */
    @Transactional
    public Result handle(String provider, String gatewayTxId, String orderCode, long amount, String rawPayload) {
        if (txRepo.existsByGatewayTxId(gatewayTxId)) {
            return Result.DUPLICATE;
        }
        Optional<PurchaseOrder> opt = orders.findWithLockByOrderCode(orderCode);
        if (opt.isEmpty()) {
            log.warn("Payment {} references unknown order code {} (amount {})", gatewayTxId, orderCode, amount);
            return Result.UNKNOWN_ORDER;
        }
        PurchaseOrder order = opt.get();

        PaymentTransaction tx = new PaymentTransaction();
        tx.setOrderId(order.getId());
        tx.setProvider(provider);
        tx.setGatewayTxId(gatewayTxId);
        tx.setAmount(amount);
        tx.setRawPayload(rawPayload);

        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            tx.setStatus(PaymentStatus.NEEDS_REVIEW);
            txRepo.save(tx);
            log.warn("Payment {} for order {} in status {} needs manual review", gatewayTxId, orderCode,
                    order.getStatus());
            return Result.NEEDS_REVIEW;
        }
        if (amount != order.getTotalAmount()) {
            tx.setStatus(PaymentStatus.MISMATCH_AMOUNT);
            txRepo.save(tx);
            log.warn("Payment {} amount {} != order {} total {}", gatewayTxId, amount, orderCode,
                    order.getTotalAmount());
            return Result.MISMATCH_AMOUNT;
        }
        if (order.getOrderType() == OrderType.RENEW_VPS && !renewable(order)) {
            tx.setStatus(PaymentStatus.NEEDS_REVIEW);
            txRepo.save(tx);
            return Result.NEEDS_REVIEW;
        }

        tx.setStatus(PaymentStatus.SUCCESS);
        txRepo.save(tx);
        fulfill(order);
        return Result.PAID;
    }

    private boolean renewable(PurchaseOrder order) {
        return vpsRepo.findById(order.getTargetVpsId())
                .map(v -> v.getStatus() != VpsStatus.TERMINATED && v.getStatus() != VpsStatus.ERROR)
                .orElse(false);
    }

    private void fulfill(PurchaseOrder order) {
        Instant now = Instant.now();
        order.setStatus(OrderStatus.PAID);
        order.setPaidAt(now);

        if (order.getOrderType() == OrderType.NEW_VPS) {
            IpPool ip = ips.findById(order.getIpPoolId()).orElseThrow();
            VpsInstance vps = new VpsInstance();
            vps.setUserId(order.getUserId());
            vps.setNodeId(ip.getNodeId());
            vps.setPlanId(order.getPlanId());
            vps.setOsTemplateId(order.getOsTemplateId());
            vps.setHostname(order.getHostname());
            vps.setIpPoolId(ip.getId());
            vps.setSshPublicKey(order.getSshPublicKey());
            vps.setStatus(VpsStatus.PROVISIONING);
            vps = vpsRepo.save(vps);

            ip.setStatus(IpStatus.ASSIGNED);
            ip.setVpsId(vps.getId());
            ip.setReservedOrderId(null);
            ip.setReservedUntil(null);

            order.setTargetVpsId(vps.getId());
            order.setStatus(OrderStatus.PROVISIONING);
            provisioning.enqueue(vps.getId(), order.getId(), JobAction.CREATE_VPS, Map.of());
        } else {
            VpsInstance vps = vpsRepo.findById(order.getTargetVpsId()).orElseThrow();
            long addDays = ProvisioningService.DAYS_PER_MONTH * order.getMonths();
            boolean wasSuspended = vps.getStatus() == VpsStatus.SUSPENDED;
            Instant base = wasSuspended || vps.getExpiresAt() == null || vps.getExpiresAt().isBefore(now)
                    ? now : vps.getExpiresAt();
            vps.setExpiresAt(base.plus(addDays, ChronoUnit.DAYS));
            if (wasSuspended) {
                vps.setSuspendedAt(null);
                provisioning.enqueue(vps.getId(), order.getId(), JobAction.UNSUSPEND_VPS, Map.of());
            }
            order.setStatus(OrderStatus.COMPLETED);
        }
    }
}
