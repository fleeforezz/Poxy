package com.poxy.service;

import com.poxy.common.ApiException;
import com.poxy.domain.Enums.UserRole;
import com.poxy.domain.Enums.UserStatus;
import com.poxy.domain.User;
import com.poxy.dto.Dtos.*;
import com.poxy.repo.Repositories.UserRepository;
import com.poxy.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) {
            throw ApiException.conflict("Email đã được đăng ký");
        }
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(req.password()));
        u.setFullName(req.fullName().trim());
        u.setRole(UserRole.USER);
        u.setStatus(UserStatus.ACTIVE);
        // Đơn giản hóa: email .edu.vn được coi là sinh viên. Sau này nên xác thực email bằng OTP.
        u.setStudentVerified(email.endsWith(".edu.vn"));
        u = users.save(u);
        return toAuth(u);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User u = users.findByEmail(req.email().trim().toLowerCase(Locale.ROOT))
                .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng"));
        if (u.getStatus() == UserStatus.BANNED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa");
        }
        return toAuth(u);
    }

    @Transactional(readOnly = true)
    public UserInfo me(UUID userId) {
        return toInfo(users.findById(userId).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Phiên không hợp lệ")));
    }

    @Transactional
    public UserInfo updateProfile(UUID userId, UpdateProfileRequest req) {
        User u = users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Phiên không hợp lệ"));
        if (req.fullName() != null && !req.fullName().isBlank()) {
            u.setFullName(req.fullName().trim());
        }
        if (req.avatarUrl() != null) {
            String trimmed = req.avatarUrl().trim();
            if (trimmed.isEmpty()) {
                u.setAvatarUrl(null);
            } else if (trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("data:image/")) {
                u.setAvatarUrl(trimmed);
            } else {
                throw ApiException.badRequest("URL ảnh đại diện không hợp lệ");
            }
        }
        u = users.save(u);
        return toInfo(u);
    }

    private AuthResponse toAuth(User u) {
        return new AuthResponse(jwt.generate(u), "Bearer", jwt.ttlSeconds(), toInfo(u));
    }

    private UserInfo toInfo(User u) {
        return new UserInfo(u.getId(), u.getEmail(), u.getFullName(), u.getRole(), u.isStudentVerified(), u.getAvatarUrl());
    }
}
