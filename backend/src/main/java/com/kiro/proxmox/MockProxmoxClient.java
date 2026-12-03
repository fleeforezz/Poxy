package com.kiro.proxmox;

import com.kiro.domain.Node;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;

/** Proxmox giả lập trong bộ nhớ, dùng để test toàn bộ luồng mà không cần server Proxmox thật. */
@Component
@ConditionalOnProperty(name = "kiro.proxmox.mock", havingValue = "true", matchIfMissing = true)
public class MockProxmoxClient implements ProxmoxClient {
    private static final Logger log = LoggerFactory.getLogger(MockProxmoxClient.class);

    private final AtomicInteger vmidSeq = new AtomicInteger(100);
    private final Map<String, String> vms = new ConcurrentHashMap<>();

    private String key(Node node, int vmid) {
        return node.getName() + ":" + vmid;
    }

    @Override
    public String version(Node node) {
        return "mock-8.2";
    }

    @Override
    public int nextVmid(Node node) {
        return vmidSeq.getAndIncrement();
    }

    @Override
    public void createVm(Node node, VmSpec spec) {
        sleep(500);
        vms.put(key(node, spec.vmid()), "running");
        log.info("[MOCK] created VM {} ({}) ip={} on {}", spec.vmid(), spec.name(), spec.ip(), node.getName());
    }

    @Override
    public void power(Node node, int vmid, String action) {
        String state = switch (action) {
            case "start", "reboot" -> "running";
            case "stop", "shutdown" -> "stopped";
            default -> throw new IllegalArgumentException("Unknown action " + action);
        };
        vms.put(key(node, vmid), state);
        log.info("[MOCK] VM {} {}", vmid, action);
    }

    @Override
    public void deleteVm(Node node, int vmid) {
        vms.remove(key(node, vmid));
        log.info("[MOCK] deleted VM {}", vmid);
    }

    @Override
    public void setPassword(Node node, int vmid, String username, String password) {
        log.info("[MOCK] set password for {}@VM{}", username, vmid);
    }

    @Override
    public VmMetrics metrics(Node node, int vmid) {
        String status = vms.getOrDefault(key(node, vmid), "running");
        ThreadLocalRandom r = ThreadLocalRandom.current();
        boolean up = "running".equals(status);
        return new VmMetrics(status, up ? r.nextDouble(1, 40) : 0, up ? r.nextLong(100_000_000L, 500_000_000L) : 0,
                1_073_741_824L, up ? r.nextLong(60, 100_000) : 0, r.nextLong(1_000_000L, 900_000_000L),
                r.nextLong(1_000_000L, 900_000_000L));
    }

    @Override
    public NodeTelemetry nodeTelemetry(Node node) {
        ThreadLocalRandom r = ThreadLocalRandom.current();
        if (!node.isActive()) {
            return new NodeTelemetry(false, "mock-8.2", 0, 0, node.getMaxVcpu(), 0,
                    (long) node.getMaxRamMb() * 1024L * 1024L, 0, 500_000_000_000L, 0, 0, 0, 0, "Node đang bảo trì");
        }
        long memTotal = (long) node.getMaxRamMb() * 1024L * 1024L;
        long memUsed = (long) (memTotal * r.nextDouble(0.35, 0.72));
        long rootTotal = 500_000_000_000L;
        long rootUsed = (long) (rootTotal * r.nextDouble(0.28, 0.55));
        double cpu = Math.round(r.nextDouble(12.0, 58.0) * 10.0) / 10.0;
        double ioWait = Math.round(r.nextDouble(0.4, 4.5) * 10.0) / 10.0;
        return new NodeTelemetry(
                true,
                "mock-8.2",
                cpu,
                ioWait,
                node.getMaxVcpu(),
                memUsed,
                memTotal,
                rootUsed,
                rootTotal,
                3_894_120L,
                Math.round((cpu / 12.0) * 100.0) / 100.0,
                Math.round((cpu / 13.5) * 100.0) / 100.0,
                Math.round((cpu / 15.0) * 100.0) / 100.0,
                null
        );
    }

    @Override
    public ConsoleTicket consoleTicket(Node node, int vmid) {
        return new ConsoleTicket("MOCK-" + UUID.randomUUID(), 5900 + (vmid % 100), "mock@pve", "MOCK-COOKIE");
    }

    private void sleep(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
