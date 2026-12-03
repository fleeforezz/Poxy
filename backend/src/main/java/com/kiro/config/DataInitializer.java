package com.kiro.config;

import com.kiro.common.AesCrypto;
import com.kiro.domain.*;
import com.kiro.domain.Enums.*;
import com.kiro.repo.Repositories.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/** Tạo tài khoản admin và (tùy chọn) dữ liệu demo để test Swagger ngay lập tức. */
@Component
public class DataInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final KiroProperties props;
    private final UserRepository users;
    private final NodeRepository nodes;
    private final PlanRepository plans;
    private final OsTemplateRepository templates;
    private final IpPoolRepository ips;
    private final PasswordEncoder encoder;
    private final AesCrypto crypto;

    public DataInitializer(KiroProperties props, UserRepository users, NodeRepository nodes, PlanRepository plans,
                           OsTemplateRepository templates, IpPoolRepository ips, PasswordEncoder encoder,
                           AesCrypto crypto) {
        this.props = props;
        this.users = users;
        this.nodes = nodes;
        this.plans = plans;
        this.templates = templates;
        this.ips = ips;
        this.encoder = encoder;
        this.crypto = crypto;
    }

    @Override
    public void run(ApplicationArguments args) {
        seedAdmin();
        if (props.dev().seedDemoData() && nodes.count() == 0) {
            seedDemo();
        }
    }

    private void seedAdmin() {
        String email = props.admin().email().toLowerCase();
        if (users.existsByEmail(email)) {
            return;
        }
        User admin = new User();
        admin.setEmail(email);
        admin.setPasswordHash(encoder.encode(props.admin().password()));
        admin.setFullName("Administrator");
        admin.setRole(UserRole.ADMIN);
        admin.setStatus(UserStatus.ACTIVE);
        users.save(admin);
        log.info("Created admin account: {}", email);
    }

    private void seedDemo() {
        Node node = new Node();
        node.setName("pve-demo");
        node.setApiBaseUrl("https://127.0.0.1:8006/api2/json");
        node.setTokenId("kiro-api@pve!backend");
        node.setTokenSecretEnc(crypto.encrypt("demo-secret"));
        node.setDefaultStorage("local-lvm");
        node.setPublicBridge("vmbr0");
        node.setNatBridge("vmbr1");
        node.setMaxVcpu(32);
        node.setMaxRamMb(65536);
        node = nodes.save(node);

        plans.save(plan("student-kvm-1", "Student KVM 1", VmType.KVM, 1, 1024, 20, 100, 60000, 20));
        plans.save(plan("student-kvm-2", "Student KVM 2", VmType.KVM, 2, 2048, 40, 200, 120000, 20));
        plans.save(plan("student-nat-1", "Student NAT 1", VmType.NAT, 1, 512, 10, 50, 30000, 0));

        templates.save(template(node, "Ubuntu 22.04 LTS", "ubuntu-22.04", 9000, "ubuntu"));
        templates.save(template(node, "Debian 12", "debian-12", 9001, "debian"));

        List<IpPool> pool = new ArrayList<>();
        for (int i = 11; i <= 20; i++) {
            pool.add(ip(node, IpType.PUBLIC_V4, "203.0.113." + i, 24, "203.0.113.1"));
            pool.add(ip(node, IpType.INTERNAL_NAT, "10.10.0." + i, 24, "10.10.0.1"));
        }
        ips.saveAll(pool);
        log.info("Seeded demo data (mock node, 3 plans, 2 OS templates, 20 IPs)");
    }

    private Plan plan(String code, String name, VmType type, int vcpu, int ram, int disk, int bw, long price,
                      int discount) {
        Plan p = new Plan();
        p.setCode(code);
        p.setName(name);
        p.setVmType(type);
        p.setVcpu(vcpu);
        p.setRamMb(ram);
        p.setDiskGb(disk);
        p.setBandwidthMbps(bw);
        p.setPriceMonthly(price);
        p.setStudentDiscountPct(discount);
        return p;
    }

    private OsTemplate template(Node node, String name, String slug, int vmid, String user) {
        OsTemplate t = new OsTemplate();
        t.setNodeId(node.getId());
        t.setName(name);
        t.setSlug(slug);
        t.setVmType(VmType.KVM);
        t.setProxmoxTemplateVmid(vmid);
        t.setDefaultUser(user);
        return t;
    }

    private IpPool ip(Node node, IpType type, String address, int cidr, String gw) {
        IpPool p = new IpPool();
        p.setNodeId(node.getId());
        p.setIpType(type);
        p.setIpAddress(address);
        p.setCidrPrefix(cidr);
        p.setGateway(gw);
        return p;
    }
}
