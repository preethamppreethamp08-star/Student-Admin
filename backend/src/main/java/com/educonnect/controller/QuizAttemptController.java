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

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/quizzes")
public class QuizAttemptController {

    private static final long SUBMISSION_GRACE_SECONDS = 30L;

    private final QuizRepository quizRepository;
    private final QuizAttemptRepository attemptRepository;
    private final UserRepository userRepository;
    private final QuizMapper quizMapper;

    public QuizAttemptController(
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

    @RequestMapping(value = "/{id}/start", method = {RequestMethod.GET, RequestMethod.POST})
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional
    public ResponseEntity<QuizStartResponse> startQuiz(
            @PathVariable Long id,
            Authentication authentication
    ) {
        Quiz quiz = quizRepository.findById(id)
                .orElseThrow(() -> new ApiException("Quiz not found.", HttpStatus.NOT_FOUND));

        if (!Boolean.TRUE.equals(quiz.getPublished())) {
            throw new ApiException("Quiz is not currently published.", HttpStatus.FORBIDDEN);
        }
        if (quiz.getQuestions() == null || quiz.getQuestions().isEmpty()) {
            throw new ApiException("This quiz does not contain any questions yet.", HttpStatus.BAD_REQUEST);
        }

        User student = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("Student not found.", HttpStatus.UNAUTHORIZED));

        if (!Boolean.TRUE.equals(quiz.getAllowRetake())
                && attemptRepository.existsByQuizIdAndStudentIdAndStatus(id, student.getId(), AttemptStatus.SUBMITTED)) {
            throw new ApiException(
                    "You have already completed this quiz. Multiple attempts are not permitted by your instructor.",
                    HttpStatus.CONFLICT
            );
        }

        long maxDurationSeconds = quiz.getDurationMinutes() * 60L;
        Instant now = Instant.now();

        QuizAttempt activeAttempt = attemptRepository
                .findFirstByQuizIdAndStudentIdAndStatusOrderByStartedAtDesc(id, student.getId(), AttemptStatus.IN_PROGRESS)
                .orElse(null);

        if (activeAttempt != null) {
            long elapsed = Duration.between(activeAttempt.getStartedAt(), now).getSeconds();
            if (elapsed >= maxDurationSeconds + SUBMISSION_GRACE_SECONDS) {
                // Auto-close stale expired in-progress session with zero answers
                activeAttempt.setStatus(AttemptStatus.SUBMITTED);
                activeAttempt.setTimeSpentSeconds((int) maxDurationSeconds);
                activeAttempt.setSubmittedAt(activeAttempt.getStartedAt().plusSeconds(maxDurationSeconds));
                attemptRepository.save(activeAttempt);

                if (!Boolean.TRUE.equals(quiz.getAllowRetake())) {
                    throw new ApiException(
                            "Your previous quiz session expired and was finalized.",
                            HttpStatus.CONFLICT
                    );
                }
                activeAttempt = null;
            }
        }

        if (activeAttempt == null) {
            activeAttempt = new QuizAttempt();
            activeAttempt.setQuiz(quiz);
            activeAttempt.setStudent(student);
            activeAttempt.setStatus(AttemptStatus.IN_PROGRESS);
            activeAttempt.setTotalMarks(quiz.getTotalMarks());
            activeAttempt.setTotalQuestions(quiz.getQuestions().size());
            activeAttempt.setStartedAt(now);
            activeAttempt = attemptRepository.save(activeAttempt);
        }

        long elapsedSeconds = Math.max(0L, Duration.between(activeAttempt.getStartedAt(), now).getSeconds());
        long remainingSeconds = Math.max(1L, maxDurationSeconds - elapsedSeconds);

        // Correct answers are strictly omitted from QuizQuestionStudentDto
        List<QuizQuestionStudentDto> questions = quiz.getQuestions().stream()
                .map(q -> new QuizQuestionStudentDto(
                        q.getId(),
                        q.getQuestionText(),
                        q.getOptionA(),
                        q.getOptionB(),
                        q.getOptionC(),
                        q.getOptionD(),
                        q.getMarks()
                ))
                .toList();

        return ResponseEntity.ok(new QuizStartResponse(
                quizMapper.toDto(quiz, false),
                questions,
                remainingSeconds,
                activeAttempt.getStartedAt()
        ));
    }

    @PostMapping("/{id}/submit")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional
    public ResponseEntity<QuizAttemptResultDto> submitQuiz(
            @PathVariable Long id,
            @Valid @RequestBody QuizSubmitRequest request,
            Authentication authentication
    ) {
        Quiz quiz = quizRepository.findById(id)
                .orElseThrow(() -> new ApiException("Quiz not found.", HttpStatus.NOT_FOUND));

        if (!Boolean.TRUE.equals(quiz.getPublished())) {
            throw new ApiException("Quiz is not currently published.", HttpStatus.FORBIDDEN);
        }

        User student = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("Student not found.", HttpStatus.UNAUTHORIZED));

        if (!Boolean.TRUE.equals(quiz.getAllowRetake())
                && attemptRepository.existsByQuizIdAndStudentIdAndStatus(id, student.getId(), AttemptStatus.SUBMITTED)) {
            throw new ApiException(
                    "Duplicate quiz submission blocked: you have already submitted this quiz.",
                    HttpStatus.CONFLICT
            );
        }

        QuizAttempt attempt = attemptRepository
                .findFirstByQuizIdAndStudentIdAndStatusOrderByStartedAtDesc(id, student.getId(), AttemptStatus.IN_PROGRESS)
                .orElseThrow(() -> new ApiException(
                        "No active quiz session found. Please start the quiz from the quiz portal first.",
                        HttpStatus.BAD_REQUEST
                ));

        Instant now = Instant.now();
        long maxDurationSeconds = quiz.getDurationMinutes() * 60L;
        long serverElapsedSeconds = Math.max(1L, Duration.between(attempt.getStartedAt(), now).getSeconds());

        if (serverElapsedSeconds > maxDurationSeconds + SUBMISSION_GRACE_SECONDS) {
            throw new ApiException(
                    "Quiz submission rejected: the allotted " + quiz.getDurationMinutes() + "-minute duration has expired.",
                    HttpStatus.BAD_REQUEST
            );
        }

        double rawMarks = 0.0;
        double questionSum = quiz.getQuestions().stream().mapToDouble(QuizQuestion::getMarks).sum();
        int correctCount = 0;

        attempt.setTotalMarks(quiz.getTotalMarks());
        attempt.setTotalQuestions(quiz.getQuestions().size());
        attempt.setTimeSpentSeconds((int) Math.min(serverElapsedSeconds, maxDurationSeconds));
        attempt.setStatus(AttemptStatus.SUBMITTED);
        attempt.setSubmittedAt(now);

        List<QuizAnswer> answerEntities = new ArrayList<>();
        for (QuizQuestion q : quiz.getQuestions()) {
            Integer selected = request.answers().get(q.getId());
            if (selected != null && (selected < 0 || selected > 3)) {
                selected = null;
            }
            boolean isCorrect = selected != null && selected.equals(q.getCorrectOptionIndex());
            double earned = isCorrect ? q.getMarks() : 0.0;
            if (isCorrect) correctCount++;
            rawMarks += earned;

            QuizAnswer ans = new QuizAnswer();
            ans.setAttempt(attempt);
            ans.setQuestion(q);
            ans.setSelectedOptionIndex(selected);
            ans.setIsCorrect(isCorrect);
            ans.setMarksEarned(earned);
            answerEntities.add(ans);
        }

        double scale = questionSum > 0 ? quiz.getTotalMarks() / questionSum : 1.0;
        double finalMarks = Math.round(rawMarks * scale * 100.0) / 100.0;
        double pct = quiz.getTotalMarks() > 0
                ? Math.round((finalMarks / quiz.getTotalMarks()) * 1000.0) / 10.0
                : 0.0;

        attempt.setMarksObtained(finalMarks);
        attempt.setPercentage(pct);
        attempt.setCorrectCount(correctCount);
        attempt.getAnswers().clear();
        attempt.getAnswers().addAll(answerEntities);

        QuizAttempt saved = attemptRepository.save(attempt);
        return ResponseEntity.status(HttpStatus.CREATED).body(quizMapper.toAttemptDto(saved, true));
    }
}
