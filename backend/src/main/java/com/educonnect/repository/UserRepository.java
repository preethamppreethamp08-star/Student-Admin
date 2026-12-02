package com.educonnect.repository;

import com.educonnect.entity.Role;
import com.educonnect.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByRollNumberIgnoreCase(String rollNumber);
    boolean existsByAdminIdIgnoreCase(String adminId);
    boolean existsByRole(Role role);
    List<User> findAllByRoleOrderByCreatedAtDesc(Role role);
}
