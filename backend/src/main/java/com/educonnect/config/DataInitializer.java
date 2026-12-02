package com.educonnect.config;

import com.educonnect.entity.AccountStatus;
import com.educonnect.entity.Role;
import com.educonnect.entity.User;
import com.educonnect.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${educonnect.admin.init-email:}")
    private String initAdminEmail;

    @Value("${educonnect.admin.init-password:}")
    private String initAdminPassword;

    @Value("${educonnect.admin.init-name:System Administrator}")
    private String initAdminName;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!userRepository.existsByRole(Role.ADMIN)
                && StringUtils.hasText(initAdminEmail)
                && StringUtils.hasText(initAdminPassword)) {
            User admin = new User();
            admin.setFullName(initAdminName.trim());
            admin.setEmail(initAdminEmail.trim().toLowerCase());
            admin.setPasswordHash(passwordEncoder.encode(initAdminPassword));
            admin.setRole(Role.ADMIN);
            admin.setStatus(AccountStatus.ACTIVE);
            admin.setDepartment("Academic Administration");
            userRepository.save(admin);
        }
    }
}
