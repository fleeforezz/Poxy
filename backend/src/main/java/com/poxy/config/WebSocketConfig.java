package com.poxy.config;

import com.poxy.proxmox.ConsoleWebSocketHandler;
import com.poxy.proxmox.NodeTelemetryWebSocketHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import org.springframework.web.socket.server.standard.ServletServerContainerFactoryBean;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {
    private final ConsoleWebSocketHandler consoleHandler;
    private final NodeTelemetryWebSocketHandler nodeTelemetryHandler;

    public WebSocketConfig(ConsoleWebSocketHandler consoleHandler,
                           NodeTelemetryWebSocketHandler nodeTelemetryHandler) {
        this.consoleHandler = consoleHandler;
        this.nodeTelemetryHandler = nodeTelemetryHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(consoleHandler, "/ws/console")
                .setAllowedOrigins("http://localhost:5173", "http://localhost:3000");
        registry.addHandler(nodeTelemetryHandler, "/ws/admin/nodes")
                .setAllowedOrigins("http://localhost:5173", "http://localhost:3000");
    }

    @Bean
    ServletServerContainerFactoryBean createWebSocketContainer() {
        ServletServerContainerFactoryBean container = new ServletServerContainerFactoryBean();
        container.setMaxBinaryMessageBufferSize(1024 * 1024);
        container.setMaxTextMessageBufferSize(64 * 1024);
        return container;
    }
}
