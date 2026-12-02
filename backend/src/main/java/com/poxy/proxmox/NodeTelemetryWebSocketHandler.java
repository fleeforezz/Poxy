package com.poxy.proxmox;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.poxy.domain.Node;
import com.poxy.proxmox.ProxmoxClient.NodeTelemetry;
import com.poxy.repo.Repositories.NodeRepository;
import com.poxy.security.AuthUser;
import com.poxy.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.*;

/**
 * Đẩy dữ liệu telemetry thời gian thực của Node Proxmox qua WebSocket mỗi 2 giây.
 * URL: /ws/admin/nodes?nodeId=<uuid>&token=<jwt>
 */
@Component
public class NodeTelemetryWebSocketHandler extends TextWebSocketHandler {
    private static final Logger log = LoggerFactory.getLogger(NodeTelemetryWebSocketHandler.class);

    private final NodeRepository nodes;
    private final ProxmoxClient proxmox;
    private final JwtService jwt;
    private final ObjectMapper mapper;
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(2);
    private final Map<String, ScheduledFuture<?>> tasks = new ConcurrentHashMap<>();

    public NodeTelemetryWebSocketHandler(NodeRepository nodes, ProxmoxClient proxmox,
                                         JwtService jwt, ObjectMapper mapper) {
        this.nodes = nodes;
        this.proxmox = proxmox;
        this.jwt = jwt;
        this.mapper = mapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        Map<String, String> params = parseQuery(session.getUri());
        String token = params.get("token");
        String nodeIdRaw = params.get("nodeId");

        Optional<AuthUser> auth = token == null ? Optional.empty() : jwt.parse(token);
        if (auth.isEmpty() || !"ADMIN".equals(auth.get().role()) || nodeIdRaw == null) {
            session.close(CloseStatus.POLICY_VIOLATION.withReason("Unauthorized"));
            return;
        }

        UUID nodeId;
        try {
            nodeId = UUID.fromString(nodeIdRaw);
        } catch (IllegalArgumentException e) {
            session.close(CloseStatus.BAD_DATA.withReason("Invalid nodeId"));
            return;
        }

        ScheduledFuture<?> future = scheduler.scheduleAtFixedRate(() -> {
            if (!session.isOpen()) return;
            try {
                Node node = nodes.findById(nodeId).orElse(null);
                if (node == null) {
                    session.close(CloseStatus.NORMAL.withReason("Node not found"));
                    return;
                }
                NodeTelemetry telemetry = proxmox.nodeTelemetry(node);
                Map<String, Object> payload = Map.of(
                        "type", "NODE_TELEMETRY",
                        "timestamp", Instant.now().toString(),
                        "nodeId", node.getId().toString(),
                        "active", node.isActive(),
                        "telemetry", telemetry
                );
                String json = mapper.writeValueAsString(payload);
                synchronized (session) {
                    if (session.isOpen()) {
                        session.sendMessage(new TextMessage(json));
                    }
                }
            } catch (Exception ex) {
                log.debug("Telemetry stream error for node {}: {}", nodeId, ex.getMessage());
            }
        }, 0, 2, TimeUnit.SECONDS);

        tasks.put(session.getId(), future);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        ScheduledFuture<?> f = tasks.remove(session.getId());
        if (f != null) f.cancel(true);
    }

    private static Map<String, String> parseQuery(URI uri) {
        Map<String, String> map = new HashMap<>();
        if (uri == null || uri.getRawQuery() == null) return map;
        for (String pair : uri.getRawQuery().split("&")) {
            int idx = pair.indexOf('=');
            if (idx > 0) {
                String k = URLDecoder.decode(pair.substring(0, idx), StandardCharsets.UTF_8);
                String v = URLDecoder.decode(pair.substring(idx + 1), StandardCharsets.UTF_8);
                map.put(k, v);
            }
        }
        return map;
    }
}
