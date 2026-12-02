package com.educonnect.controller;

import com.educonnect.dto.LmsDtos.*;
import com.educonnect.entity.AccountStatus;
import com.educonnect.entity.Role;
import com.educonnect.entity.User;
import com.educonnect.exception.GlobalExceptionHandler.ApiException;
import com.educonnect.repository.UserRepository;
import com.educonnect.security.JwtTokenProvider;
import com.educonnect.service.AdminSetupService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AdminSetupService adminSetupService;

    public AuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider,
            AdminSetupService adminSetupService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.adminSetupService = adminSetupService;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of("status", "UP"));
    }

    @GetMapping("/admin/setup-status")
    public ResponseEntity<AdminSetupStatusResponse> getAdminSetupStatus() {
        return ResponseEntity.ok(adminSetupService.getSetupStatus());
    }

    @PostMapping("/admin/setup")
    public ResponseEntity<AuthResponse> setupInitialAdmin(
            @Valid @RequestBody InitialAdminSetupRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminSetupService.initializeFirstAdmin(request));
    }

    @PostMapping("/login/student")
    public ResponseEntity<AuthResponse> loginStudent(@Valid @RequestBody LoginRequest request) {
        return authenticateWithRole(request.email(), request.password(), Role.STUDENT);
    }

    @PostMapping("/login/admin")
    public ResponseEntity<AuthResponse> loginAdmin(@Valid @RequestBody LoginRequest request) {
        return authenticateWithRole(request.email(), request.password(), Role.ADMIN);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return authenticateWithRole(request.email(), request.password(), request.expectedRole());
    }

    private ResponseEntity<AuthResponse> authenticateWithRole(
            String rawEmail,
            String rawPassword,
            Role requiredRole
    ) {
        User user = userRepository.findByEmailIgnoreCase(rawEmail.trim())
                .orElseThrow(() -> new ApiException("Invalid email or password.", HttpStatus.UNAUTHORIZED));

        if (!passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            throw new ApiException("Invalid email or password.", HttpStatus.UNAUTHORIZED);
        }
        if (requiredRole != null && user.getRole() != requiredRole) {
            throw new ApiException(
                    "Access denied: this login page is restricted to " + requiredRole.name() + " accounts.",
                    HttpStatus.FORBIDDEN
            );
        }
        if (user.getStatus() == AccountStatus.SUSPENDED) {
            throw new ApiException("Your account is suspended. Contact the administrator.", HttpStatus.FORBIDDEN);
        }

        String token = jwtTokenProvider.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return ResponseEntity.ok(new AuthResponse(token, "Bearer", UserDto.from(user)));
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> registerStudent(@Valid @RequestBody StudentRegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        String roll = request.rollNumber().trim().toUpperCase();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException("An account with this email already exists.", HttpStatus.CONFLICT);
        }
        if (userRepository.existsByRollNumberIgnoreCase(roll)) {
            throw new ApiException("A student with this Roll Number already exists.", HttpStatus.CONFLICT);
        }

        // Always enforce STUDENT role on public registration
        User student = new User();
        student.setFullName(request.fullName().trim());
        student.setEmail(email);
        student.setPasswordHash(passwordEncoder.encode(request.password()));
        student.setRole(Role.STUDENT);
        student.setStatus(AccountStatus.ACTIVE);
        student.setRollNumber(roll);
        student.setDepartment(request.department().trim());
        student.setSemester(request.semester().trim());

        User saved = userRepository.save(student);
        String token = jwtTokenProvider.generateToken(saved.getId(), saved.getEmail(), saved.getRole().name());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new AuthResponse(token, "Bearer", UserDto.from(saved)));
    }

    @PostMapping("/register/admin")
    public ResponseEntity<UserDto> registerAdmin(@Valid @RequestBody AdminRegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        String adminId = request.adminId().trim().toUpperCase();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException("An account with this email address already exists.", HttpStatus.CONFLICT);
        }
        if (userRepository.existsByAdminIdIgnoreCase(adminId)) {
            throw new ApiException("An administrator with this Employee / Admin ID already exists.", HttpStatus.CONFLICT);
        }

        // Always enforce ADMIN role on the server; never trust a client-supplied role
        User admin = new User();
        admin.setFullName(request.fullName().trim());
        admin.setEmail(email);
        admin.setAdminId(adminId);
        admin.setDepartment(request.department().trim());
        admin.setPasswordHash(passwordEncoder.encode(request.password()));
        admin.setRole(Role.ADMIN);
        admin.setStatus(AccountStatus.ACTIVE);

        User saved = userRepository.save(admin);
        return ResponseEntity.status(HttpStatus.CREATED).body(UserDto.from(saved));
    }

    @GetMapping("/me")
    public ResponseEntity<UserDto> me(Authentication authentication) {
        User user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("User not found.", HttpStatus.NOT_FOUND));
        if (user.getStatus() == AccountStatus.SUSPENDED) {
            throw new ApiException("Your account is suspended.", HttpStatus.FORBIDDEN);
        }
        return ResponseEntity.ok(UserDto.from(user));
    }
}
