package com.educonnect.controller;

import com.educonnect.dto.LmsDtos.*;
import com.educonnect.entity.*;
import com.educonnect.exception.GlobalExceptionHandler.ApiException;
import com.educonnect.repository.QuizAttemptRepository;
import com.educonnect.repository.QuizRepository;
import com.educonnect.repository.UserRepository;
import com.educonnect.service.QuizMapper;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/quizzes")
public class QuizController {

    private final QuizRepository quizRepository;
    private final QuizAttemptRepository attemptRepository;
    private final UserRepository userRepository;
    private final QuizMapper quizMapper;

    public QuizController(
            QuizRepository quizRepository,
            QuizAttemptRepository attemptRepository,
            UserRepository userRepository,
            QuizMapper quizMapper
    ) {
        this.quizRepository = quizRepository;
        this.attemptRepository = attemptRepository;
        this.userRepository = userRepository;
        this.quizMapper = quizMapper;
    }

    @GetMapping
    public ResponseEntity<List<QuizDto>> listQuizzes(Authentication authentication) {
        User user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("User not found.", HttpStatus.UNAUTHORIZED));

        if (user.getRole() == Role.ADMIN) {
            return ResponseEntity.ok(
                    quizRepository.findAllByOrderByCreatedAtDesc().stream()
                            .map(q -> quizMapper.toDto(q, true))
                            .toList()
            );
        }

        // Never expose questions/correct answers to students on listing
        return ResponseEntity.ok(
                quizRepository.findAllByPublishedTrueOrderByCreatedAtDesc().stream()
                        .map(q -> quizMapper.toDto(q, false))
                        .toList()
        );
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<QuizDto> createQuiz(
            @Valid @RequestBody CreateQuizRequest request,
            Authentication authentication
    ) {
        User admin = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("Admin not found.", HttpStatus.UNAUTHORIZED));

        Quiz quiz = new Quiz();
        quiz.setSubjectName(request.subjectName().trim());
        quiz.setTitle(request.title().trim());
        quiz.setDescription(request.description().trim());
        quiz.setDurationMinutes(request.durationMinutes());
        quiz.setTotalMarks(request.totalMarks());
        quiz.setPublished(Boolean.TRUE.equals(request.published()));
        quiz.setAllowRetake(Boolean.TRUE.equals(request.allowRetake()));
        quiz.setCreatedBy(admin);

        for (QuizQuestionInputDto qDto : request.questions()) {
            QuizQuestion q = new QuizQuestion();
            q.setQuiz(quiz);
            q.setQuestionText(qDto.questionText().trim());
            q.setOptionA(qDto.optionA().trim());
            q.setOptionB(qDto.optionB().trim());
            q.setOptionC(qDto.optionC().trim());
            q.setOptionD(qDto.optionD().trim());
            q.setCorrectOptionIndex(qDto.correctOptionIndex());
            q.setMarks(qDto.marks());
            quiz.getQuestions().add(q);
        }

        Quiz saved = quizRepository.save(quiz);
        return ResponseEntity.status(HttpStatus.CREATED).body(quizMapper.toDto(saved, true));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<QuizDto> updateQuiz(
            @PathVariable Long id,
            @Valid @RequestBody CreateQuizRequest request
    ) {
        Quiz quiz = quizRepository.findById(id)
                .orElseThrow(() -> new ApiException("Quiz not found.", HttpStatus.NOT_FOUND));

        quiz.setSubjectName(request.subjectName().trim());
        quiz.setTitle(request.title().trim());
        quiz.setDescription(request.description().trim());
        quiz.setDurationMinutes(request.durationMinutes());
        quiz.setTotalMarks(request.totalMarks());
        quiz.setPublished(Boolean.TRUE.equals(request.published()));
        quiz.setAllowRetake(Boolean.TRUE.equals(request.allowRetake()));

        boolean hasAttempts = attemptRepository.existsByQuizId(id);
        if (!hasAttempts) {
            quiz.getQuestions().clear();
            for (QuizQuestionInputDto qDto : request.questions()) {
                QuizQuestion q = new QuizQuestion();
                q.setQuiz(quiz);
                q.setQuestionText(qDto.questionText().trim());
                q.setOptionA(qDto.optionA().trim());
                q.setOptionB(qDto.optionB().trim());
                q.setOptionC(qDto.optionC().trim());
                q.setOptionD(qDto.optionD().trim());
                q.setCorrectOptionIndex(qDto.correctOptionIndex());
                q.setMarks(qDto.marks());
                quiz.getQuestions().add(q);
            }
        } else {
            Map<Long, QuizQuestion> existingById = quiz.getQuestions().stream()
                    .collect(Collectors.toMap(QuizQuestion::getId, Function.identity()));
            Set<Long> incomingIds = request.questions().stream()
                    .map(QuizQuestionInputDto::id)
                    .filter(qId -> qId != null)
                    .collect(Collectors.toSet());

            boolean removingAttemptedQuestions = existingById.keySet().stream()
                    .anyMatch(existingId -> !incomingIds.contains(existingId));
            if (removingAttemptedQuestions) {
                throw new ApiException(
                        "Cannot remove existing questions from a quiz that already has student attempts. You may edit question text, options, marks, or add new questions.",
                        HttpStatus.CONFLICT
                );
            }

            for (QuizQuestionInputDto qDto : request.questions()) {
                QuizQuestion q = (qDto.id() != null) ? existingById.get(qDto.id()) : null;
                if (q == null) {
                    q = new QuizQuestion();
                    q.setQuiz(quiz);
                    quiz.getQuestions().add(q);
                }
                q.setQuestionText(qDto.questionText().trim());
                q.setOptionA(qDto.optionA().trim());
                q.setOptionB(qDto.optionB().trim());
                q.setOptionC(qDto.optionC().trim());
                q.setOptionD(qDto.optionD().trim());
                q.setCorrectOptionIndex(qDto.correctOptionIndex());
                q.setMarks(qDto.marks());
            }
        }

        return ResponseEntity.ok(quizMapper.toDto(quizRepository.save(quiz), true));
    }

    @PatchMapping("/{id}/toggle-publish")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<QuizDto> togglePublish(@PathVariable Long id) {
        Quiz quiz = quizRepository.findById(id)
                .orElseThrow(() -> new ApiException("Quiz not found.", HttpStatus.NOT_FOUND));
        quiz.setPublished(!Boolean.TRUE.equals(quiz.getPublished()));
        return ResponseEntity.ok(quizMapper.toDto(quizRepository.save(quiz), true));
    }

    @PatchMapping("/{id}/toggle-retake")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<QuizDto> toggleRetake(@PathVariable Long id) {
        Quiz quiz = quizRepository.findById(id)
                .orElseThrow(() -> new ApiException("Quiz not found.", HttpStatus.NOT_FOUND));
        quiz.setAllowRetake(!Boolean.TRUE.equals(quiz.getAllowRetake()));
        return ResponseEntity.ok(quizMapper.toDto(quizRepository.save(quiz), true));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteQuiz(@PathVariable Long id) {
        Quiz quiz = quizRepository.findById(id)
                .orElseThrow(() -> new ApiException("Quiz not found.", HttpStatus.NOT_FOUND));
        quizRepository.delete(quiz);
        return ResponseEntity.noContent().build();
    }
}
