package com.poxy.web;

import com.poxy.common.AesCrypto;
import com.poxy.common.ApiException;
import com.poxy.domain.*;
import com.poxy.domain.Enums.*;
import com.poxy.dto.Dtos.*;
import com.poxy.proxmox.ProxmoxClient;
import com.poxy.repo.Repositories.*;
import com.poxy.service.ProvisioningService;
import com.poxy.service.VpsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "6. Admin (role ADMIN)")
public class AdminController {
    private final NodeRepository nodes;
    private final PlanRepository plans;
    private final OsTemplateRepository templates;
    private final IpPoolRepository ips;
    private final OrderRepository orders;
    private final VpsRepository vpsRepo;
    private final JobRepository jobs;
    private final PaymentTransactionRepository payments;
    private final AesCrypto crypto;
    private final ProxmoxClient proxmox;
    private final VpsService vpsService;

    public AdminController(NodeRepository nodes, PlanRepository plans, OsTemplateRepository templates,
                           IpPoolRepository ips, OrderRepository orders, VpsRepository vpsRepo, JobRepository jobs,
                           PaymentTransactionRepository payments, AesCrypto crypto, ProxmoxClient proxmox,
                           VpsService vpsService) {
        this.nodes = nodes;
        this.plans = plans;
        this.templates = templates;
        this.ips = ips;
        this.orders = orders;
        this.vpsRepo = vpsRepo;
        this.jobs = jobs;
        this.payments = payments;
        this.crypto = crypto;
        this.proxmox = proxmox;
        this.vpsService = vpsService;
    }

    // ---------- Nodes ----------
    @Operation(summary = "Thêm node Proxmox", description = "`tokenSecret` được mã hóa AES-GCM trước khi lưu.")
    @PostMapping("/nodes")
    @ResponseStatus(HttpStatus.CREATED)
    public NodeResponse createNode(@Valid @RequestBody NodeRequest r) {
        Node n = new Node();
        n.setName(r.name().trim());
        n.setApiBaseUrl(r.apiBaseUrl().trim().replaceAll("/+$", ""));
        n.setTokenId(r.tokenId());
        n.setTokenSecretEnc(crypto.encrypt(r.tokenSecret()));
        if (r.consolePassword() != null && !r.consolePassword().isBlank()) {
            n.setConsolePasswordEnc(crypto.encrypt(r.consolePassword()));
        }
        n.setDefaultStorage(r.defaultStorage());
        n.setPublicBridge(r.publicBridge());
        n.setNatBridge(r.natBridge());
        n.setMaxVcpu(r.maxVcpu());
        n.setMaxRamMb(r.maxRamMb());
        return toNode(nodes.save(n));
    }

    @Operation(summary = "Danh sách node")
    @GetMapping("/nodes")
    public List<NodeResponse> listNodes() {
        return nodes.findAll().stream().map(this::toNode).toList();
    }

    @Operation(summary = "Cập nhật mật khẩu user Proxmox để mở Serial Terminal (termproxy)")
    @PatchMapping("/nodes/{id}/console-password")
    public NodeResponse setNodeConsolePassword(@PathVariable UUID id,
                                               @Valid @RequestBody NodeConsolePasswordRequest r) {
        Node n = nodes.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy node"));
        n.setConsolePasswordEnc(crypto.encrypt(r.consolePassword()));
        return toNode(nodes.save(n));
    }

    @Operation(summary = "Kiểm tra kết nối tới node Proxmox")
    @PostMapping("/nodes/{id}/test-connection")
    public Map<String, Object> testConnection(@PathVariable UUID id) {
        Node n = nodes.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy node"));
        try {
            return Map.of("ok", true, "version", proxmox.version(n));
        } catch (Exception e) {
            return Map.of("ok", false, "error", String.valueOf(e.getMessage()));
        }
    }

    // ---------- Plans ----------
    @Operation(summary = "Tạo gói VPS")
    @PostMapping("/plans")
    @ResponseStatus(HttpStatus.CREATED)
    public Plan createPlan(@Valid @RequestBody PlanRequest r) {
        if (plans.existsByCode(r.code())) {
            throw ApiException.conflict("Mã gói đã tồn tại");
        }
        return plans.save(applyPlan(new Plan(), r));
    }

    @Operation(summary = "Cập nhật gói VPS (ghi đè toàn bộ trường)")
    @PutMapping("/plans/{id}")
    public Plan updatePlan(@PathVariable UUID id, @Valid @RequestBody PlanRequest r) {
        Plan p = plans.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy gói"));
        return plans.save(applyPlan(p, r));
    }

    @Operation(summary = "Danh sách tất cả gói (kể cả đã ẩn)")
    @GetMapping("/plans")
    public List<Plan> listPlans() {
        return plans.findAll();
    }

    // ---------- OS templates ----------
    @Operation(summary = "Thêm hệ điều hành (template Proxmox)")
    @PostMapping("/os-templates")
    @ResponseStatus(HttpStatus.CREATED)
    public OsTemplate createTemplate(@Valid @RequestBody OsTemplateRequest r) {
        if (r.vmType() == VmType.NAT) {
            throw ApiException.badRequest("Template chỉ là KVM hoặc LXC");
        }
        if (!nodes.existsById(r.nodeId())) {
            throw ApiException.notFound("Không tìm thấy node");
        }
        OsTemplate t = new OsTemplate();
        t.setNodeId(r.nodeId());
        t.setName(r.name());
        t.setSlug(r.slug());
        t.setVmType(r.vmType());
        t.setProxmoxTemplateVmid(r.proxmoxTemplateVmid());
        t.setDefaultUser(r.defaultUser());
        t.setActive(r.active() == null || r.active());
        return templates.save(t);
    }

    @Operation(summary = "Danh sách hệ điều hành (kể cả đã ẩn)")
    @GetMapping("/os-templates")
    public List<OsTemplate> listTemplates() {
        return templates.findAll();
    }

    // ---------- IP pools ----------
    @Operation(summary = "Thêm hàng loạt IP vào pool", description = "Bỏ qua các IP đã tồn tại trên node.")
    @PostMapping("/ip-pools")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> addIps(@Valid @RequestBody IpPoolRequest r) {
        if (!nodes.existsById(r.nodeId())) {
            throw ApiException.notFound("Không tìm thấy node");
        }
        var existing = ips.findAll().stream().filter(i -> i.getNodeId().equals(r.nodeId()))
                .map(IpPool::getIpAddress).toList();
        List<IpPool> toSave = new ArrayList<>();
        for (String ip : r.ips().stream().map(String::trim).distinct().toList()) {
            if (existing.contains(ip)) {
                continue;
            }
            IpPool p = new IpPool();
            p.setNodeId(r.nodeId());
            p.setIpType(r.ipType());
            p.setIpAddress(ip);
            p.setCidrPrefix(r.cidrPrefix());
            p.setGateway(r.gateway());
            toSave.add(p);
        }
        ips.saveAll(toSave);
        return Map.of("added", toSave.size(), "skipped", r.ips().size() - toSave.size());
    }

    @Operation(summary = "Danh sách IP (lọc theo status nếu cần)")
    @GetMapping("/ip-pools")
    public List<IpPool> listIps(@RequestParam(required = false) IpStatus status) {
        return status == null ? ips.findAll() : ips.findByStatus(status);
    }

    // ---------- Orders / payments / VPS / jobs ----------
    @Operation(summary = "Tất cả đơn hàng")
    @GetMapping("/orders")
    public List<PurchaseOrder> listOrders() {
        return orders.findAll();
    }

    @Operation(summary = "Tất cả giao dịch thanh toán (kiểm tra MISMATCH_AMOUNT / NEEDS_REVIEW)")
    @GetMapping("/payments")
    public List<PaymentTransaction> listPayments() {
        return payments.findAll();
    }

    @Operation(summary = "Tất cả VPS")
    @GetMapping("/vps")
    public List<VpsInstance> listVps() {
        List<VpsInstance> all = vpsRepo.findAll();
        all.forEach(v -> v.setRootPasswordEnc(null)); // không lộ mật khẩu đã mã hóa
        return all;
    }

    @Operation(summary = "Khóa VPS thủ công (vi phạm ToS, đào coin...)")
    @PostMapping("/vps/{id}/suspend")
    public VpsResponse suspend(@PathVariable UUID id) {
        return vpsService.adminSuspend(id);
    }

    @Operation(summary = "100 job cấp phát gần nhất")
    @GetMapping("/provisioning-jobs")
    public List<ProvisioningJob> listJobs() {
        return jobs.findTop100ByOrderByCreatedAtDesc();
    }

    @Operation(summary = "Chạy lại job bị FAILED")
    @PostMapping("/provisioning-jobs/{id}/retry")
    @Transactional
    public ProvisioningJob retry(@PathVariable UUID id) {
        ProvisioningJob j = jobs.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy job"));
        if (j.getStatus() != JobStatus.FAILED) {
            throw ApiException.conflict("Chỉ chạy lại được job FAILED");
        }
        j.setStatus(JobStatus.QUEUED);
        j.setAttempts(0);
        j.setErrorMessage(null);
        j.setUpdatedAt(Instant.now());
        if (j.getAction() == JobAction.CREATE_VPS || j.getAction() == JobAction.REINSTALL_OS) {
            vpsRepo.findById(j.getVpsId()).ifPresent(v -> v.setStatus(VpsStatus.PROVISIONING));
            if (j.getOrderId() != null) {
                orders.findById(j.getOrderId()).ifPresent(o -> o.setStatus(OrderStatus.PROVISIONING));
            }
        }
        return j;
    }

    // ---------- helpers ----------
    private Plan applyPlan(Plan p, PlanRequest r) {
        p.setCode(r.code());
        p.setName(r.name());
        p.setVmType(r.vmType());
        p.setVcpu(r.vcpu());
        p.setRamMb(r.ramMb());
        p.setDiskGb(r.diskGb());
        p.setBandwidthMbps(r.bandwidthMbps());
        p.setPriceMonthly(r.priceMonthly());
        p.setStudentDiscountPct(r.studentDiscountPct());
        p.setActive(r.active() == null || r.active());
        return p;
    }

    private NodeResponse toNode(Node n) {
        return new NodeResponse(n.getId(), n.getName(), n.getApiBaseUrl(), n.getTokenId(), n.getDefaultStorage(),
                n.getPublicBridge(), n.getNatBridge(), n.getMaxVcpu(), n.getMaxRamMb(), n.isActive());
    }
}
