package com.kiro.service;

import com.kiro.common.AesCrypto;
import com.kiro.common.Randoms;
import com.kiro.domain.*;
import com.kiro.domain.Enums.*;
import com.kiro.proxmox.ProxmoxClient;
import com.kiro.proxmox.ProxmoxClient.VmSpec;
import com.kiro.repo.Repositories.*;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Worker xử lý các job Proxmox bất đồng bộ (đọc từ bảng provisioning_jobs).
 * Một luồng duy nhất poll mỗi 3 giây; job được "claim" bằng UPDATE có điều kiện nên an toàn nếu chạy nhiều instance.
 */
@Service
@RequiredArgsConstructor
public class ProvisioningService {
    private static final Logger log = LoggerFactory.getLogger(ProvisioningService.class);
    private static final int MAX_ATTEMPTS = 3;
    /** Quy ước: 1 tháng thuê = 30 ngày. */
    public static final long DAYS_PER_MONTH = 30;

    private final JobRepository jobs;
    private final VpsRepository vpsRepo;
    private final OrderRepository orders;
    private final PlanRepository plans;
    private final OsTemplateRepository templates;
    private final NodeRepository nodes;
    private final IpPoolRepository ips;
    private final ProxmoxClient proxmox;
    private final AesCrypto crypto;

    public ProvisioningJob enqueue(UUID vpsId, UUID orderId, JobAction action, Map<String, String> payload) {
        ProvisioningJob j = new ProvisioningJob();
        j.setVpsId(vpsId);
        j.setOrderId(orderId);
        j.setAction(action);
        j.setPayload(payload == null ? new HashMap<>() : new HashMap<>(payload));
        return jobs.save(j);
    }

    /** Job đang RUNNING khi server tắt đột ngột sẽ được đưa về QUEUED. */
    @EventListener(ApplicationReadyEvent.class)
    public void recoverStuckJobs() {
        int n = jobs.transitionAll(JobStatus.RUNNING, JobStatus.QUEUED, Instant.now());
        if (n > 0) {
            log.warn("Re-queued {} stuck jobs", n);
        }
    }

    @Scheduled(fixedDelay = 3000, initialDelay = 5000)
    public void poll() {
        for (ProvisioningJob job : jobs.findTop10ByStatusOrderByCreatedAtAsc(JobStatus.QUEUED)) {
            if (jobs.transition(job.getId(), JobStatus.QUEUED, JobStatus.RUNNING, Instant.now()) == 0) {
                continue; // instance khác đã nhận
            }
            run(job.getId());
        }
    }

    private void run(UUID jobId) {
        ProvisioningJob job = jobs.findById(jobId).orElseThrow();
        try {
            switch (job.getAction()) {
                case CREATE_VPS -> provision(job, false);
                case REINSTALL_OS -> provision(job, true);
                case SUSPEND_VPS -> power(job, "stop");
                case UNSUSPEND_VPS -> unsuspend(job);
                case TERMINATE_VPS -> terminate(job);
            }
            job.setStatus(JobStatus.SUCCEEDED);
            job.setErrorMessage(null);
        } catch (Exception e) {
            log.error("Job {} ({}) failed: {}", job.getId(), job.getAction(), e.toString());
            onFailure(job, e);
        }
        job.setUpdatedAt(Instant.now());
        jobs.save(job);
    }

    private void onFailure(ProvisioningJob job, Exception e) {
        job.setAttempts(job.getAttempts() + 1);
        String msg = String.valueOf(e);
        job.setErrorMessage(msg.length() > 1000 ? msg.substring(0, 1000) : msg);
        if (job.getAttempts() < MAX_ATTEMPTS) {
            job.setStatus(JobStatus.QUEUED);
            return;
        }
        job.setStatus(JobStatus.FAILED);
        if (job.getAction() == JobAction.CREATE_VPS || job.getAction() == JobAction.REINSTALL_OS) {
            vpsRepo.findById(job.getVpsId()).ifPresent(v -> {
                v.setStatus(VpsStatus.ERROR);
                vpsRepo.save(v);
            });
            if (job.getOrderId() != null) {
                orders.findById(job.getOrderId()).ifPresent(o -> {
                    o.setStatus(OrderStatus.FAILED);
                    orders.save(o);
                });
            }
        }
    }

    /** Tạo mới hoặc cài lại OS (giữ nguyên IP & ngày hết hạn). */
    private void provision(ProvisioningJob job, boolean reinstall) {
        VpsInstance vps = vpsRepo.findById(job.getVpsId()).orElseThrow();
        Node node = nodes.findById(vps.getNodeId()).orElseThrow();
        Plan plan = plans.findById(vps.getPlanId()).orElseThrow();
        IpPool ip = ips.findById(vps.getIpPoolId()).orElseThrow();

        if (reinstall) {
            vps.setOsTemplateId(UUID.fromString(job.getPayload().get("osTemplateId")));
            if (vps.getVmid() != null) {
                proxmox.deleteVm(node, vps.getVmid());
                vps.setVmid(null);
            }
            vps.setStatus(VpsStatus.PROVISIONING);
            vpsRepo.save(vps);
        }
        OsTemplate tpl = templates.findById(vps.getOsTemplateId()).orElseThrow();

        String password = Randoms.password(16);
        int vmid = proxmox.nextVmid(node);
        String bridge = plan.getVmType() == VmType.NAT && node.getNatBridge() != null
                ? node.getNatBridge() : node.getPublicBridge();
        VmSpec spec = new VmSpec(vmid, vps.getHostname(), tpl.getProxmoxTemplateVmid(), tpl.getVmType(),
                tpl.getDefaultUser(), password, vps.getSshPublicKey(), plan.getVcpu(), plan.getRamMb(),
                plan.getDiskGb(), plan.getBandwidthMbps(), ip.getIpAddress(), ip.getCidrPrefix(), ip.getGateway(),
                bridge, node.getDefaultStorage());
        try {
            proxmox.createVm(node, spec);
        } catch (RuntimeException e) {
            try {
                proxmox.deleteVm(node, vmid); // dọn VM dở dang
            } catch (RuntimeException ignored) {
                // best effort
            }
            throw e;
        }

        vps.setVmid(vmid);
        vps.setRootPasswordEnc(crypto.encrypt(password));
        vps.setStatus(VpsStatus.RUNNING);
        if (!reinstall && job.getOrderId() != null) {
            PurchaseOrder order = orders.findById(job.getOrderId()).orElseThrow();
            vps.setExpiresAt(Instant.now().plus(DAYS_PER_MONTH * order.getMonths(), ChronoUnit.DAYS));
            order.setStatus(OrderStatus.COMPLETED);
            orders.save(order);
        }
        vpsRepo.save(vps);
    }

    private void power(ProvisioningJob job, String action) {
        VpsInstance vps = vpsRepo.findById(job.getVpsId()).orElseThrow();
        if (vps.getVmid() == null) {
            return;
        }
        proxmox.power(nodes.findById(vps.getNodeId()).orElseThrow(), vps.getVmid(), action);
    }

    private void unsuspend(ProvisioningJob job) {
        VpsInstance vps = vpsRepo.findById(job.getVpsId()).orElseThrow();
        if (vps.getVmid() != null) {
            proxmox.power(nodes.findById(vps.getNodeId()).orElseThrow(), vps.getVmid(), "start");
        }
        vps.setStatus(VpsStatus.RUNNING);
        vpsRepo.save(vps);
    }

    private void terminate(ProvisioningJob job) {
        VpsInstance vps = vpsRepo.findById(job.getVpsId()).orElseThrow();
        if (vps.getVmid() != null) {
            proxmox.deleteVm(nodes.findById(vps.getNodeId()).orElseThrow(), vps.getVmid());
        }
        if (vps.getIpPoolId() != null) {
            ips.findById(vps.getIpPoolId()).ifPresent(ip -> {
                ip.setStatus(IpStatus.AVAILABLE);
                ip.setVpsId(null);
                ip.setReservedOrderId(null);
                ip.setReservedUntil(null);
                ips.save(ip);
            });
        }
    }
}
