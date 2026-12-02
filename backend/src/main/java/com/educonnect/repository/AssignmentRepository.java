package com.educonnect.repository;

import com.educonnect.entity.Assignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
    List<Assignment> findAllByOrderByCreatedAtDesc();
    List<Assignment> findAllByPublishedTrueOrderByCreatedAtDesc();
}
