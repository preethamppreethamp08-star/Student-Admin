package com.educonnect.repository;

import com.educonnect.entity.AttemptStatus;
import com.educonnect.entity.QuizAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {
    List<QuizAttempt> findAllByStatusOrderBySubmittedAtDesc(AttemptStatus status);
    List<QuizAttempt> findAllByStudentIdAndStatusOrderBySubmittedAtDesc(Long studentId, AttemptStatus status);
    boolean existsByQuizId(Long quizId);
    boolean existsByQuizIdAndStudentIdAndStatus(Long quizId, Long studentId, AttemptStatus status);
    Optional<QuizAttempt> findFirstByQuizIdAndStudentIdAndStatusOrderByStartedAtDesc(
            Long quizId, Long studentId, AttemptStatus status);
}
