package com.kiro.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
        info = @Info(title = "Kiro API", version = "0.1.0",
                description = "API nền tảng cho thuê VPS cho sinh viên (Proxmox VE, thanh toán trước theo đơn hàng).\n\n"
                        + "**Cách test:** gọi `POST /api/v1/auth/login` → copy `accessToken` → bấm nút **Authorize** và dán token."),
        security = @SecurityRequirement(name = "bearerAuth"))
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class OpenApiConfig {
}
