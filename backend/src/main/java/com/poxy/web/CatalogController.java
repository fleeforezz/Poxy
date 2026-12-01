package com.poxy.web;

import com.poxy.domain.Enums.IpStatus;
import com.poxy.domain.Enums.IpType;
import com.poxy.domain.Enums.VmType;
import com.poxy.domain.OsTemplate;
import com.poxy.dto.Dtos.PlanView;
import com.poxy.repo.Repositories.IpPoolRepository;
import com.poxy.repo.Repositories.OsTemplateRepository;
import com.poxy.repo.Repositories.PlanRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "2. Catalog (công khai)")
@SecurityRequirements
public class CatalogController {
    private final PlanRepository plans;
    private final OsTemplateRepository templates;
    private final IpPoolRepository ips;

    public CatalogController(PlanRepository plans, OsTemplateRepository templates, IpPoolRepository ips) {
        this.plans = plans;
        this.templates = templates;
        this.ips = ips;
    }

    @Operation(summary = "Danh sách gói VPS đang bán, kèm số IP còn trống")
    @GetMapping("/plans")
    public List<PlanView> plans() {
        return plans.findByActiveTrueOrderByPriceMonthlyAsc().stream().map(p -> {
            IpType type = p.getVmType() == VmType.NAT ? IpType.INTERNAL_NAT : IpType.PUBLIC_V4;
            return new PlanView(p.getId(), p.getCode(), p.getName(), p.getVmType(), p.getVcpu(), p.getRamMb(),
                    p.getDiskGb(), p.getBandwidthMbps(), p.getPriceMonthly(), p.getStudentDiscountPct(),
                    ips.countByStatusAndIpType(IpStatus.AVAILABLE, type));
        }).toList();
    }

    @Operation(summary = "Danh sách hệ điều hành hỗ trợ")
    @GetMapping("/os-templates")
    public List<OsTemplate> osTemplates() {
        return templates.findByActiveTrue();
    }
}
