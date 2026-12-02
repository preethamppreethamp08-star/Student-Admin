package com.educonnect.controller;

import com.educonnect.dto.LmsDtos.QuizAttemptResultDto;
import com.educonnect.entity.AttemptStatus;
import com.educonnect.entity.User;
import com.educonnect.exception.GlobalExceptionHandler.ApiException;
import com.educonnect.repository.QuizAttemptRepository;
import com.educonnect.repository.UserRepository;
import com.educonnect.service.QuizMapper;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ResultController {

    private final QuizAttemptRepository attemptRepository;
    private final UserRepository userRepository;
    private final QuizMapper quizMapper;

    public ResultController(
            QuizAttemptRepository attemptRepository,
            UserRepository userRepository,
            QuizMapper quizMapper
    ) {
        this.attemptRepository = attemptRepository;
        this.userRepository = userRepository;
        this.quizMapper = quizMapper;
    }

    @GetMapping({"/quizzes/results", "/results"})
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<QuizAttemptResultDto>> listAllResults() {
        return ResponseEntity.ok(
                attemptRepository.findAllByStatusOrderBySubmittedAtDesc(AttemptStatus.SUBMITTED).stream()
                        .map(a -> quizMapper.toAttemptDto(a, false))
                        .toList()
        );
    }

    @GetMapping({"/quizzes/my-results", "/results/my"})
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<List<QuizAttemptResultDto>> listMyResults(Authentication authentication) {
        User student = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("Student not found.", HttpStatus.UNAUTHORIZED));

        return ResponseEntity.ok(
                attemptRepository.findAllByStudentIdAndStatusOrderBySubmittedAtDesc(student.getId(), AttemptStatus.SUBMITTED).stream()
                        .map(a -> quizMapper.toAttemptDto(a, true))
                        .toList()
        );
    }
}
