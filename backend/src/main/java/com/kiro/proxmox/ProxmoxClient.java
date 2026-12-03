package com.kiro.proxmox;

import com.kiro.domain.Enums.VmType;
import com.kiro.domain.Node;

public interface ProxmoxClient {

    /** Kiểm tra kết nối, trả về phiên bản Proxmox. */
    String version(Node node);

    int nextVmid(Node node);

    /** Clone template, cấu hình tài nguyên + Cloud-Init rồi khởi động. Chặn tới khi xong. */
    void createVm(Node node, VmSpec spec);

    /** action: start | stop | shutdown | reboot */
    void power(Node node, int vmid, String action);

    void deleteVm(Node node, int vmid);

    void setPassword(Node node, int vmid, String username, String password);

    VmMetrics metrics(Node node, int vmid);

    NodeTelemetry nodeTelemetry(Node node);

    ConsoleTicket consoleTicket(Node node, int vmid);

    record VmSpec(int vmid, String name, int templateVmid, VmType templateType, String ciUser, String ciPassword,
                  String sshPublicKey, int vcpu, int ramMb, int diskGb, int bandwidthMbps,
                  String ip, int cidrPrefix, String gateway, String bridge, String storage) {}

    record VmMetrics(String status, double cpuPercent, long memUsedBytes, long memTotalBytes,
                     long uptimeSeconds, long netInBytes, long netOutBytes) {}

    record NodeTelemetry(boolean connected, String pveVersion, double cpuPercent, double ioWaitPercent,
                         int cpus, long memUsedBytes, long memTotalBytes,
                         long rootfsUsedBytes, long rootfsTotalBytes,
                         long uptimeSeconds, double loadAvg1, double loadAvg5, double loadAvg15,
                         String error) {}

    record ConsoleTicket(String ticket, int port, String user, String authCookie) {}
}
