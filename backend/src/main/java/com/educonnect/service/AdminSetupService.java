package com.educonnect.service;

import com.educonnect.dto.LmsDtos.*;
import com.educonnect.entity.AccountStatus;
import com.educonnect.entity.Role;
import com.educonnect.entity.User;
import com.educonnect.exception.GlobalExceptionHandler.ApiException;
import com.educonnect.repository.UserRepository;
import com.educonnect.security.JwtTokenProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@Service
public class AdminSetupService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final Object setupLock = new Object();

    @Value("${educonnect.admin.setup-key:}")
    private String configuredSetupKey;

    public AdminSetupService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    public AdminSetupStatusResponse getSetupStatus() {
        boolean adminInitialized = userRepository.existsByRole(Role.ADMIN);
        boolean setupKeyConfigured = StringUtils.hasText(configuredSetupKey);
        return new AdminSetupStatusResponse(adminInitialized, true, setupKeyConfigured);
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public AuthResponse initializeFirstAdmin(InitialAdminSetupRequest request) {
        synchronized (setupLock) {
            if (userRepository.existsByRole(Role.ADMIN)) {
                throw new ApiException(
                        "Initial administrator setup is disabled because an Admin account already exists.",
                        HttpStatus.FORBIDDEN
                );
            }

            if (!StringUtils.hasText(configuredSetupKey)) {
                throw new ApiException(
                        "Administrator setup is disabled until EDUCONNECT_ADMIN_SETUP_KEY is configured on the server.",
                        HttpStatus.FORBIDDEN
                );
            }

            String providedKey = request.setupKey() != null ? request.setupKey().trim() : "";
            if (!StringUtils.hasText(providedKey)) {
                throw new ApiException(
                        "Administrator setup key is required.",
                        HttpStatus.FORBIDDEN
                );
            }

            boolean validKey = MessageDigest.isEqual(
                    configuredSetupKey.trim().getBytes(StandardCharsets.UTF_8),
                    providedKey.getBytes(StandardCharsets.UTF_8)
            );
            if (!validKey) {
                throw new ApiException(
                        "Invalid administrator setup key.",
                        HttpStatus.FORBIDDEN
                );
            }

            String email = request.email().trim().toLowerCase();
            if (userRepository.existsByEmailIgnoreCase(email)) {
                throw new ApiException(
                        "An account with this email address already exists.",
                        HttpStatus.CONFLICT
                );
            }

            User admin = new User();
            admin.setFullName(request.fullName().trim());
            admin.setEmail(email);
            admin.setPasswordHash(passwordEncoder.encode(request.password()));
            admin.setRole(Role.ADMIN);
            admin.setStatus(AccountStatus.ACTIVE);
            admin.setDepartment("Academic Administration");

            User saved = userRepository.save(admin);
            String token = jwtTokenProvider.generateToken(
                    saved.getId(),
                    saved.getEmail(),
                    saved.getRole().name()
            );
            return new AuthResponse(token, "Bearer", UserDto.from(saved));
        }
    }
}
