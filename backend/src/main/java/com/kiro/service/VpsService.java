package com.kiro.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kiro.common.AesCrypto;
import com.kiro.common.ApiException;
import com.kiro.common.Randoms;
import com.kiro.config.KiroProperties;
import com.kiro.domain.*;
import com.kiro.domain.Enums.*;
import com.kiro.dto.Dtos.*;
import com.kiro.proxmox.ProxmoxClient;
import com.kiro.proxmox.ProxmoxClient.ConsoleTicket;
import com.kiro.proxmox.ProxmoxClient.VmMetrics;
import com.kiro.repo.Repositories.*;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class VpsService {
    private static final Logger log = LoggerFactory.getLogger(VpsService.class);
    private static final int CONSOLE_TTL_SECONDS = 30;

    private final VpsRepository vpsRepo;
    private final PlanRepository plans;
    private final OsTemplateRepository templates;
    private final NodeRepository nodes;
    private final IpPoolRepository ips;
    private final ProxmoxClient proxmox;
    private final ProvisioningService provisioning;
    private final AesCrypto crypto;
    private final StringRedisTemplate redis;
    private final ObjectMapper mapper;
    private final KiroProperties props;

    @Transactional(readOnly = true)
    public List<VpsResponse> list(UUID userId) {
        return vpsRepo.findByUserIdAndStatusNotOrderByCreatedAtDesc(userId, VpsStatus.TERMINATED).stream()
                .map(v -> toResponse(v, false)).toList();
    }

    @Transactional(readOnly = true)
    public VpsResponse get(UUID userId, UUID id) {
        return toResponse(owned(userId, id), true);
    }

    @Transactional
    public VpsResponse power(UUID userId, UUID id, String action) {
        VpsInstance v = owned(userId, id);
        requireOperable(v);
        proxmox.power(node(v), v.getVmid(), action);
        v.setStatus(action.equals("start") || action.equals("reboot") ? VpsStatus.RUNNING : VpsStatus.STOPPED);
        return toResponse(v, false);
    }

    @Transactional(readOnly = true)
    public VmMetrics metrics(UUID userId, UUID id) {
        VpsInstance v = owned(userId, id);
        requireOperable(v);
        return proxmox.metrics(node(v), v.getVmid());
    }

    @Transactional
    public VpsResponse reinstall(UUID userId, UUID id, UUID osTemplateId) {
        VpsInstance v = owned(userId, id);
        if (v.getStatus() != VpsStatus.RUNNING && v.getStatus() != VpsStatus.STOPPED) {
            throw ApiException.conflict("VPS đang ở trạng thái " + v.getStatus() + ", không thể cài lại");
        }
        OsTemplate tpl = templates.findById(osTemplateId).filter(OsTemplate::isActive)
                .orElseThrow(() -> ApiException.notFound("Hệ điều hành không tồn tại"));
        if (!tpl.getNodeId().equals(v.getNodeId())) {
            throw ApiException.badRequest("Hệ điều hành này không có trên node của VPS");
        }
        Plan plan = plans.findById(v.getPlanId()).orElseThrow();
        if (plan.getVmType() != VmType.NAT && plan.getVmType() != tpl.getVmType()) {
            throw ApiException.badRequest("Hệ điều hành không tương thích với gói");
        }
        v.setStatus(VpsStatus.PROVISIONING);
        provisioning.enqueue(v.getId(), null, JobAction.REINSTALL_OS, Map.of("osTemplateId", osTemplateId.toString()));
        return toResponse(v, false);
    }

    @Transactional
    public PasswordResponse resetPassword(UUID userId, UUID id) {
        VpsInstance v = owned(userId, id);
        requireOperable(v);
        OsTemplate tpl = templates.findById(v.getOsTemplateId()).orElseThrow();
        String password = Randoms.password(16);
        proxmox.setPassword(node(v), v.getVmid(), tpl.getDefaultUser(), password);
        v.setRootPasswordEnc(crypto.encrypt(password));
        return new PasswordResponse(password);
    }

    /** Cấp vé 1 lần (30s) lưu Redis để mở noVNC. Nơi relay WebSocket sẽ GETDEL vé này. */
    @Transactional(readOnly = true)
    public ConsoleTicketResponse consoleTicket(UUID userId, UUID id) {
        VpsInstance v = owned(userId, id);
        requireOperable(v);
        ConsoleTicket t = proxmox.consoleTicket(node(v), v.getVmid());
        String ticketId = UUID.randomUUID().toString();
        try {
            String json = mapper.writeValueAsString(Map.of("userId", userId.toString(), "vpsId", v.getId().toString(),
                    "nodeId", v.getNodeId().toString(), "vmid", v.getVmid(), "pveTicket", t.ticket(),
                    "pveUser", t.user(), "authCookie", t.authCookie(), "port", t.port()));
            redis.opsForValue().set("console:ticket:" + ticketId, json, Duration.ofSeconds(CONSOLE_TTL_SECONDS));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
        return new ConsoleTicketResponse(ticketId, CONSOLE_TTL_SECONDS, "/ws/console?ticket=" + ticketId);
    }

    /** Admin: khóa thủ công (vi phạm ToS...). */
    @Transactional
    public VpsResponse adminSuspend(UUID id) {
        VpsInstance v = vpsRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy VPS"));
        if (v.getStatus() != VpsStatus.RUNNING && v.getStatus() != VpsStatus.STOPPED) {
            throw ApiException.conflict("VPS đang ở trạng thái " + v.getStatus());
        }
        suspend(v);
        return toResponse(v, false);
    }

    /** Quá hạn → SUSPENDED; quá hạn + grace → TERMINATED (thu hồi IP). Gọi định kỳ bởi scheduler. */
    @Transactional
    public void runLifecycle() {
        Instant now = Instant.now();
        for (VpsInstance v : vpsRepo.findByStatusInAndExpiresAtBefore(
                List.of(VpsStatus.RUNNING, VpsStatus.STOPPED), now)) {
            log.info("VPS {} expired -> SUSPENDED", v.getId());
            suspend(v);
        }
        Instant cutoff = now.minus(props.lifecycle().suspendedGraceDays(), ChronoUnit.DAYS);
        for (VpsInstance v : vpsRepo.findByStatusAndSuspendedAtBefore(VpsStatus.SUSPENDED, cutoff)) {
            log.info("VPS {} past grace period -> TERMINATED", v.getId());
            v.setStatus(VpsStatus.TERMINATED);
            v.setTerminatedAt(now);
            provisioning.enqueue(v.getId(), null, JobAction.TERMINATE_VPS, Map.of());
        }
    }

    private void suspend(VpsInstance v) {
        v.setStatus(VpsStatus.SUSPENDED);
        v.setSuspendedAt(Instant.now());
        provisioning.enqueue(v.getId(), null, JobAction.SUSPEND_VPS, Map.of());
    }

    private VpsInstance owned(UUID userId, UUID id) {
        return vpsRepo.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Không tìm thấy VPS"));
    }

    private void requireOperable(VpsInstance v) {
        if (v.getStatus() != VpsStatus.RUNNING && v.getStatus() != VpsStatus.STOPPED) {
            throw new ApiException(HttpStatus.CONFLICT, "VPS đang ở trạng thái " + v.getStatus());
        }
        if (v.getVmid() == null) {
            throw ApiException.conflict("VPS chưa sẵn sàng");
        }
    }

    private Node node(VpsInstance v) {
        return nodes.findById(v.getNodeId()).orElseThrow();
    }

    private VpsResponse toResponse(VpsInstance v, boolean withPassword) {
        Plan plan = plans.findById(v.getPlanId()).orElseThrow();
        OsTemplate tpl = templates.findById(v.getOsTemplateId()).orElseThrow();
        IpPool ip = v.getIpPoolId() == null ? null : ips.findById(v.getIpPoolId()).orElse(null);
        String password = withPassword && v.getRootPasswordEnc() != null ? crypto.decrypt(v.getRootPasswordEnc()) : null;
        return new VpsResponse(v.getId(), v.getHostname(), v.getStatus(), plan.getId(), plan.getName(), tpl.getName(),
                plan.getVmType(), ip == null ? null : ip.getIpAddress(), ip == null ? null : ip.getCidrPrefix(),
                ip == null ? null : ip.getGateway(), tpl.getDefaultUser(), v.getVmid(), v.getExpiresAt(),
                v.getCreatedAt(), password);
    }
}
