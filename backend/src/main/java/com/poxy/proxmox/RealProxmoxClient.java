package com.poxy.proxmox;

import com.fasterxml.jackson.databind.JsonNode;
import com.poxy.common.AesCrypto;
import com.poxy.common.ApiException;
import com.poxy.config.PoxyProperties;
import com.poxy.domain.Enums.VmType;
import com.poxy.domain.Node;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import javax.net.ssl.*;
import java.net.Socket;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.security.cert.X509Certificate;
import java.time.Duration;
import java.util.Locale;

/**
 * Client gọi Proxmox VE REST API thật bằng API Token.
 * Hiện hỗ trợ KVM (clone từ template Cloud-Init). LXC chưa được hỗ trợ.
 */
@Component
@ConditionalOnProperty(name = "poxy.proxmox.mock", havingValue = "false")
public class RealProxmoxClient implements ProxmoxClient {
    private static final long TASK_TIMEOUT_MS = 5 * 60_000L;

    private final AesCrypto crypto;
    private final JdkClientHttpRequestFactory requestFactory;

    public RealProxmoxClient(AesCrypto crypto, PoxyProperties props) {
        this.crypto = crypto;
        HttpClient.Builder builder = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10));
        if (props.proxmox().insecureTls()) {
            builder.sslContext(trustAllContext());
        }
        this.requestFactory = new JdkClientHttpRequestFactory(builder.build());
        this.requestFactory.setReadTimeout(Duration.ofSeconds(60));
    }

    private RestClient client(Node node) {
        String baseUrl = node.getApiBaseUrl().replaceAll("/+$", "");
        return RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .defaultHeader("Authorization",
                        "PVEAPIToken=" + node.getTokenId() + "=" + crypto.decrypt(node.getTokenSecretEnc()))
                .build();
    }

    private JsonNode get(Node node, String uri, Object... vars) {
        return client(node).get().uri(uri, vars).retrieve().body(JsonNode.class);
    }

    private JsonNode post(Node node, MultiValueMap<String, String> form, String uri, Object... vars) {
        return client(node).post().uri(uri, vars).contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form).retrieve().body(JsonNode.class);
    }

    private JsonNode put(Node node, MultiValueMap<String, String> form, String uri, Object... vars) {
        return client(node).put().uri(uri, vars).contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form).retrieve().body(JsonNode.class);
    }

    private static MultiValueMap<String, String> form(String... kv) {
        MultiValueMap<String, String> m = new LinkedMultiValueMap<>();
        for (int i = 0; i < kv.length; i += 2) {
            m.add(kv[i], kv[i + 1]);
        }
        return m;
    }

    @Override
    public String version(Node node) {
        return get(node, "/version").path("data").path("version").asText();
    }

    @Override
    public int nextVmid(Node node) {
        return get(node, "/cluster/nextid").path("data").asInt();
    }

    @Override
    public void createVm(Node node, VmSpec s) {
        if (s.templateType() != VmType.KVM) {
            throw new UnsupportedOperationException("Proxmox thật hiện chỉ hỗ trợ template KVM");
        }
        String n = node.getName();
        // 1. Clone từ template
        JsonNode clone = post(node, form("newid", String.valueOf(s.vmid()), "name", s.name(), "full", "1",
                "storage", s.storage()), "/nodes/{node}/qemu/{tpl}/clone", n, s.templateVmid());
        waitTask(node, clone.path("data").asText());

        // 2. Resize ổ cứng
        put(node, form("disk", "scsi0", "size", s.diskGb() + "G"), "/nodes/{node}/qemu/{vmid}/resize", n, s.vmid());

        // 3. Cấu hình CPU/RAM/mạng + Cloud-Init
        double rateMBps = Math.max(1.0, s.bandwidthMbps() / 8.0);
        MultiValueMap<String, String> cfg = form(
                "cores", String.valueOf(s.vcpu()),
                "memory", String.valueOf(s.ramMb()),
                "net0", String.format(Locale.ROOT, "virtio,bridge=%s,firewall=1,rate=%.1f", s.bridge(), rateMBps),
                "ciuser", s.ciUser(),
                "cipassword", s.ciPassword(),
                "ipconfig0", "ip=" + s.ip() + "/" + s.cidrPrefix() + ",gw=" + s.gateway(),
                "nameserver", "1.1.1.1 8.8.8.8",
                "serial0", "socket",
                "onboot", "1");
        if (s.sshPublicKey() != null && !s.sshPublicKey().isBlank()) {
            // Proxmox yêu cầu giá trị sshkeys được URL-encode (dùng %20 thay vì '+')
            cfg.add("sshkeys", URLEncoder.encode(s.sshPublicKey().trim(), StandardCharsets.UTF_8).replace("+", "%20"));
        }
        post(node, cfg, "/nodes/{node}/qemu/{vmid}/config", n, s.vmid());

        // 4. Khởi động
        power(node, s.vmid(), "start");
    }

    @Override
    public void power(Node node, int vmid, String action) {
        JsonNode r = post(node, new LinkedMultiValueMap<>(), "/nodes/{node}/qemu/{vmid}/status/{action}",
                node.getName(), vmid, action);
        waitTask(node, r.path("data").asText());
    }

    @Override
    public void deleteVm(Node node, int vmid) {
        try {
            power(node, vmid, "stop");
        } catch (RuntimeException ignored) {
            // VM có thể đã tắt hoặc không tồn tại
        }
        JsonNode r = client(node).delete()
                .uri("/nodes/{node}/qemu/{vmid}?purge=1&destroy-unreferenced-disks=1", node.getName(), vmid)
                .retrieve().body(JsonNode.class);
        waitTask(node, r.path("data").asText());
    }

    @Override
    public void setPassword(Node node, int vmid, String username, String password) {
        try {
            post(node, form("username", username, "password", password),
                    "/nodes/{node}/qemu/{vmid}/agent/set-user-password", node.getName(), vmid);
        } catch (HttpClientErrorException.Forbidden ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                    "Proxmox API Token thiếu quyền VM.GuestAgent.Unrestricted trên /vms/" + vmid
                            + ". Hãy cấp quyền này trong Datacenter → Permissions.");
        } catch (HttpClientErrorException ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                    "Không thể đổi mật khẩu qua QEMU Guest Agent (VM chưa cài hoặc chưa bật qemu-guest-agent).");
        }
    }

    @Override
    public VmMetrics metrics(Node node, int vmid) {
        JsonNode d = get(node, "/nodes/{node}/qemu/{vmid}/status/current", node.getName(), vmid).path("data");
        return new VmMetrics(d.path("status").asText(), d.path("cpu").asDouble() * 100,
                d.path("mem").asLong(), d.path("maxmem").asLong(), d.path("uptime").asLong(),
                d.path("netin").asLong(), d.path("netout").asLong());
    }

    @Override
    public NodeTelemetry nodeTelemetry(Node node) {
        try {
            JsonNode d = get(node, "/nodes/{node}/status", node.getName()).path("data");
            double cpu = Math.round(d.path("cpu").asDouble(0) * 1000.0) / 10.0;
            double wait = Math.round(d.path("wait").asDouble(0) * 1000.0) / 10.0;
            int cpus = d.path("cpuinfo").path("cpus").asInt(node.getMaxVcpu());
            long memUsed = d.path("memory").path("used").asLong(0);
            long memTotal = d.path("memory").path("total").asLong((long) node.getMaxRamMb() * 1024L * 1024L);
            long rootUsed = d.path("rootfs").path("used").asLong(0);
            long rootTotal = d.path("rootfs").path("total").asLong(0);
            long uptime = d.path("uptime").asLong(0);
            JsonNode loadArr = d.path("loadavg");
            double l1 = loadArr.isArray() && loadArr.size() > 0 ? loadArr.get(0).asDouble(0) : 0;
            double l5 = loadArr.isArray() && loadArr.size() > 1 ? loadArr.get(1).asDouble(0) : 0;
            double l15 = loadArr.isArray() && loadArr.size() > 2 ? loadArr.get(2).asDouble(0) : 0;
            String pveVer = d.path("pveversion").asText(null);
            if (pveVer == null || pveVer.isBlank()) {
                pveVer = version(node);
            }
            return new NodeTelemetry(true, pveVer, cpu, wait, cpus, memUsed, memTotal,
                    rootUsed, rootTotal, uptime, l1, l5, l15, null);
        } catch (Exception ex) {
            return new NodeTelemetry(false, null, 0, 0, node.getMaxVcpu(), 0,
                    (long) node.getMaxRamMb() * 1024L * 1024L, 0, 0, 0, 0, 0, 0, ex.getMessage());
        }
    }

    @Override
    public ConsoleTicket consoleTicket(Node node, int vmid) {
        if (node.getConsolePasswordEnc() == null || node.getConsolePasswordEnc().isBlank()) {
            throw ApiException.conflict(
                    "Node chưa cấu hình mật khẩu Console (bắt buộc với termproxy). Hãy đặt ở Admin -> Node Proxmox.");
        }
        String baseUrl = node.getApiBaseUrl().replaceAll("/+$", "");
        String pveUser = node.getTokenId().contains("!")
                ? node.getTokenId().substring(0, node.getTokenId().indexOf('!'))
                : node.getTokenId();
        String password = crypto.decrypt(node.getConsolePasswordEnc());

        RestClient anon = RestClient.builder().baseUrl(baseUrl).requestFactory(requestFactory).build();
        JsonNode auth = anon.post().uri("/access/ticket")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form("username", pveUser, "password", password))
                .retrieve().body(JsonNode.class).path("data");
        String authCookie = auth.path("ticket").asText();
        String csrf = auth.path("CSRFPreventionToken").asText();

        JsonNode d = anon.post().uri("/nodes/{node}/qemu/{vmid}/termproxy", node.getName(), vmid)
                .header("Cookie", "PVEAuthCookie=" + authCookie)
                .header("CSRFPreventionToken", csrf)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(new LinkedMultiValueMap<>())
                .retrieve().body(JsonNode.class).path("data");
        return new ConsoleTicket(d.path("ticket").asText(), d.path("port").asInt(),
                d.path("user").asText(pveUser), authCookie);
    }

    private void waitTask(Node node, String upid) {
        long deadline = System.currentTimeMillis() + TASK_TIMEOUT_MS;
        while (System.currentTimeMillis() < deadline) {
            JsonNode d = get(node, "/nodes/{node}/tasks/{upid}/status", node.getName(), upid).path("data");
            if ("stopped".equals(d.path("status").asText())) {
                String exit = d.path("exitstatus").asText();
                if (!"OK".equals(exit)) {
                    throw new IllegalStateException("Proxmox task failed: " + exit);
                }
                return;
            }
            try {
                Thread.sleep(2000);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException("Interrupted while waiting for task", e);
            }
        }
        throw new IllegalStateException("Proxmox task timeout: " + upid);
    }

    /** Chỉ dùng cho dev với chứng chỉ tự ký. Không bật ở production. */
    private static SSLContext trustAllContext() {
        try {
            TrustManager tm = new X509ExtendedTrustManager() {
                public void checkClientTrusted(X509Certificate[] c, String a, Socket s) {}
                public void checkServerTrusted(X509Certificate[] c, String a, Socket s) {}
                public void checkClientTrusted(X509Certificate[] c, String a, SSLEngine e) {}
                public void checkServerTrusted(X509Certificate[] c, String a, SSLEngine e) {}
                public void checkClientTrusted(X509Certificate[] c, String a) {}
                public void checkServerTrusted(X509Certificate[] c, String a) {}
                public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
            };
            SSLContext ctx = SSLContext.getInstance("TLS");
            ctx.init(null, new TrustManager[]{tm}, null);
            return ctx;
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
