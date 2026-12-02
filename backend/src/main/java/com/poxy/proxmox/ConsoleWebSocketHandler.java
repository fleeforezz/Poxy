package com.poxy.proxmox;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.poxy.common.AesCrypto;
import com.poxy.config.PoxyProperties;
import com.poxy.domain.Node;
import com.poxy.repo.Repositories.NodeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLEngine;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509ExtendedTrustManager;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.Socket;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.cert.X509Certificate;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Cầu nối WebSocket giữa xterm.js (trình duyệt) và Proxmox termproxy (vncwebsocket).
 * Xử lý handshake {user}:{ticket}\n và framing 0:<bytes>:<data>, 1:<cols>:<rows>:, 2 (ping).
 */
@Component
public class ConsoleWebSocketHandler extends TextWebSocketHandler {
    private static final Logger log = LoggerFactory.getLogger(ConsoleWebSocketHandler.class);

    private final StringRedisTemplate redis;
    private final NodeRepository nodes;
    private final AesCrypto crypto;
    private final ObjectMapper mapper;
    private final PoxyProperties props;
    private final HttpClient httpClient;
    private final Map<String, WebSocket> upstreamSockets = new ConcurrentHashMap<>();

    public ConsoleWebSocketHandler(StringRedisTemplate redis, NodeRepository nodes, AesCrypto crypto,
                                   ObjectMapper mapper, PoxyProperties props) {
        this.redis = redis;
        this.nodes = nodes;
        this.crypto = crypto;
        this.mapper = mapper;
        this.props = props;
        HttpClient.Builder builder = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10));
        if (props.proxmox().insecureTls()) {
            builder.sslContext(trustAllContext());
        }
        this.httpClient = builder.build();
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String ticketId = extractQueryParam(session.getUri(), "ticket");
        if (ticketId == null || ticketId.isBlank()) {
            session.close(CloseStatus.POLICY_VIOLATION.withReason("Missing ticket"));
            return;
        }
        String raw = redis.opsForValue().getAndDelete("console:ticket:" + ticketId);
        if (raw == null) {
            session.close(CloseStatus.POLICY_VIOLATION.withReason("Invalid or expired ticket"));
            return;
        }
        if (props.proxmox().mock()) {
            session.sendMessage(new TextMessage(
                    "Poxy Mock Terminal (đặt PROXMOX_MOCK=false để kết nối Proxmox thật)\r\nroot@mock:~# "));
            return;
        }

        JsonNode data = mapper.readTree(raw);
        UUID nodeId = UUID.fromString(data.path("nodeId").asText());
        int vmid = data.path("vmid").asInt();
        String pveTicket = data.path("pveTicket").asText();
        String pveUser = data.path("pveUser").asText();
        String authCookie = data.path("authCookie").asText();
        int port = data.path("port").asInt();

        Node node = nodes.findById(nodeId).orElse(null);
        if (node == null) {
            session.close(CloseStatus.SERVER_ERROR.withReason("Node not found"));
            return;
        }

        String wsBase = node.getApiBaseUrl().replaceAll("/+$", "")
                .replaceFirst("^https://", "wss://")
                .replaceFirst("^http://", "ws://");
        String encodedTicket = URLEncoder.encode(pveTicket, StandardCharsets.UTF_8);
        URI target = URI.create(wsBase + "/nodes/" + node.getName() + "/qemu/" + vmid
                + "/vncwebsocket?port=" + port + "&vncticket=" + encodedTicket);

        httpClient.newWebSocketBuilder()
                .header("Cookie", "PVEAuthCookie=" + authCookie)
                .buildAsync(target, new UpstreamListener(session, pveUser, pveTicket))
                .whenComplete((ws, err) -> {
                    if (err != null) {
                        log.error("Failed to connect Proxmox termproxy for VM {}: {}", vmid, err.toString());
                        closeQuietly(session, CloseStatus.SERVER_ERROR);
                    } else if (session.isOpen()) {
                        upstreamSockets.put(session.getId(), ws);
                        ws.request(1);
                    } else {
                        ws.sendClose(WebSocket.NORMAL_CLOSURE, "Client closed");
                    }
                });
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws IOException {
        JsonNode msg = mapper.readTree(message.getPayload());
        String type = msg.path("type").asText();

        if (props.proxmox().mock()) {
            if ("input".equals(type)) {
                String d = msg.path("data").asText("");
                session.sendMessage(new TextMessage("\r".equals(d) ? "\r\nroot@mock:~# " : d));
            }
            return;
        }

        WebSocket upstream = upstreamSockets.get(session.getId());
        if (upstream == null) return;

        synchronized (upstream) {
            switch (type) {
                case "input" -> {
                    String input = msg.path("data").asText("");
                    int byteLen = input.getBytes(StandardCharsets.UTF_8).length;
                    upstream.sendText("0:" + byteLen + ":" + input, true).join();
                }
                case "resize" -> {
                    int cols = msg.path("cols").asInt(80);
                    int rows = msg.path("rows").asInt(24);
                    upstream.sendText("1:" + cols + ":" + rows + ":", true).join();
                }
                case "ping" -> upstream.sendText("2", true).join();
                default -> { }
            }
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        WebSocket upstream = upstreamSockets.remove(session.getId());
        if (upstream != null) {
            upstream.sendClose(WebSocket.NORMAL_CLOSURE, "Client disconnected");
        }
    }

    private class UpstreamListener implements WebSocket.Listener {
        private final WebSocketSession client;
        private final String pveUser;
        private final String pveTicket;
        private final AtomicBoolean authed = new AtomicBoolean(false);
        private final ByteArrayOutputStream binBuf = new ByteArrayOutputStream();
        private final StringBuilder textBuf = new StringBuilder();

        UpstreamListener(WebSocketSession client, String pveUser, String pveTicket) {
            this.client = client;
            this.pveUser = pveUser;
            this.pveTicket = pveTicket;
        }

        @Override
        public void onOpen(WebSocket webSocket) {
            webSocket.sendText(pveUser + ":" + pveTicket + "\n", true);
            webSocket.request(1);
        }

        @Override
        public CompletionStage<?> onText(WebSocket webSocket, CharSequence data, boolean last) {
            synchronized (textBuf) {
                textBuf.append(data);
                if (last) {
                    forwardOutput(webSocket, textBuf.toString());
                    textBuf.setLength(0);
                }
            }
            webSocket.request(1);
            return null;
        }

        @Override
        public CompletionStage<?> onBinary(WebSocket webSocket, ByteBuffer data, boolean last) {
            byte[] chunk = new byte[data.remaining()];
            data.get(chunk);
            synchronized (binBuf) {
                binBuf.write(chunk, 0, chunk.length);
                if (last) {
                    forwardOutput(webSocket, binBuf.toString(StandardCharsets.UTF_8));
                    binBuf.reset();
                }
            }
            webSocket.request(1);
            return null;
        }

        private void forwardOutput(WebSocket webSocket, String text) {
            if (!authed.get()) {
                if (text.startsWith("OK")) {
                    authed.set(true);
                    text = text.substring(2);
                    // Gửi resize mặc định và ký tự Enter để đánh thức getty login prompt trên serial0
                    try {
                        synchronized (webSocket) {
                            webSocket.sendText("1:80:24:", true);
                            webSocket.sendText("0:1:\r", true);
                        }
                    } catch (Exception ignored) {
                    }
                } else {
                    authed.set(true);
                }
            }
            if (!text.isEmpty() && client.isOpen()) {
                try {
                    client.sendMessage(new TextMessage(text));
                } catch (IOException e) {
                    log.debug("Client send failed: {}", e.getMessage());
                }
            }
        }

        @Override
        public CompletionStage<?> onClose(WebSocket webSocket, int statusCode, String reason) {
            upstreamSockets.remove(client.getId());
            closeQuietly(client, CloseStatus.NORMAL);
            return null;
        }

        @Override
        public void onError(WebSocket webSocket, Throwable error) {
            log.warn("Proxmox termproxy error: {}", error.toString());
            upstreamSockets.remove(client.getId());
            closeQuietly(client, CloseStatus.SERVER_ERROR);
        }
    }

    private static void closeQuietly(WebSocketSession session, CloseStatus status) {
        try {
            if (session.isOpen()) {
                session.close(status);
            }
        } catch (IOException ignored) {
        }
    }

    private static String extractQueryParam(URI uri, String key) {
        if (uri == null || uri.getRawQuery() == null) return null;
        for (String pair : uri.getRawQuery().split("&")) {
            int idx = pair.indexOf('=');
            if (idx > 0 && pair.substring(0, idx).equals(key)) {
                return pair.substring(idx + 1);
            }
        }
        return null;
    }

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
