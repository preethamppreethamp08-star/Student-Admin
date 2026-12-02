package com.educonnect.repository;

import com.educonnect.entity.AssignmentSubmission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AssignmentSubmissionRepository extends JpaRepository<AssignmentSubmission, Long> {
    List<AssignmentSubmission> findAllByOrderBySubmittedAtDesc();
    List<AssignmentSubmission> findAllByStudentIdOrderBySubmittedAtDesc(Long studentId);
    Optional<AssignmentSubmission> findByAssignmentIdAndStudentId(Long assignmentId, Long studentId);
    long countByAssignmentId(Long assignmentId);
}
