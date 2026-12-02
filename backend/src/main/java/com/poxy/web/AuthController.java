package com.poxy.web;

import com.poxy.dto.Dtos.*;
import com.poxy.security.AuthUser;
import com.poxy.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "1. Auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @Operation(summary = "Đăng ký", description = "Email kết thúc bằng `.edu.vn` sẽ được hưởng giá sinh viên.")
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        return auth.register(req);
    }

    @Operation(summary = "Đăng nhập", description = "Trả về `accessToken` để dán vào nút Authorize.")
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return auth.login(req);
    }

    @Operation(summary = "Thông tin tài khoản hiện tại")
    @GetMapping("/me")
    public UserInfo me(@AuthenticationPrincipal AuthUser user) {
        return auth.me(user.id());
    }

    @Operation(summary = "Cập nhật hồ sơ & ảnh đại diện")
    @PatchMapping("/me")
    public UserInfo updateMe(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody UpdateProfileRequest req) {
        return auth.updateProfile(user.id(), req);
    }
}
