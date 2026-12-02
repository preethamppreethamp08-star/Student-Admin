package com.educonnect.service;

import com.educonnect.dto.LmsDtos.*;
import com.educonnect.entity.Quiz;
import com.educonnect.entity.QuizAttempt;
import com.educonnect.entity.QuizQuestion;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class QuizMapper {

    public QuizDto toDto(Quiz quiz, boolean includeQuestions) {
        List<QuizQuestionInputDto> qDtos = includeQuestions
                ? quiz.getQuestions().stream()
                        .map(q -> new QuizQuestionInputDto(
                                q.getId(),
                                q.getQuestionText(),
                                q.getOptionA(),
                                q.getOptionB(),
                                q.getOptionC(),
                                q.getOptionD(),
                                q.getCorrectOptionIndex(),
                                q.getMarks()))
                        .toList()
                : null;

        return new QuizDto(
                quiz.getId(),
                quiz.getSubjectName(),
                quiz.getTitle(),
                quiz.getDescription(),
                quiz.getDurationMinutes(),
                quiz.getTotalMarks(),
                quiz.getQuestions().size(),
                quiz.getPublished(),
                Boolean.TRUE.equals(quiz.getAllowRetake()),
                quiz.getCreatedBy().getFullName(),
                quiz.getCreatedAt(),
                qDtos
        );
    }

    public QuizAttemptResultDto toAttemptDto(QuizAttempt attempt, boolean includeReviews) {
        List<QuizQuestionReviewDto> reviews = null;
        if (includeReviews && attempt.getAnswers() != null) {
            reviews = attempt.getAnswers().stream().map(ans -> {
                QuizQuestion q = ans.getQuestion();
                return new QuizQuestionReviewDto(
                        q.getId(),
                        q.getQuestionText(),
                        q.getOptionA(),
                        q.getOptionB(),
                        q.getOptionC(),
                        q.getOptionD(),
                        ans.getSelectedOptionIndex(),
                        q.getCorrectOptionIndex(),
                        ans.getIsCorrect(),
                        q.getMarks(),
                        ans.getMarksEarned()
                );
            }).toList();
        }

        return new QuizAttemptResultDto(
                attempt.getId(),
                attempt.getQuiz().getId(),
                attempt.getQuiz().getTitle(),
                attempt.getQuiz().getSubjectName(),
                attempt.getStudent().getId(),
                attempt.getStudent().getFullName(),
                attempt.getStudent().getRollNumber(),
                attempt.getMarksObtained(),
                attempt.getTotalMarks(),
                attempt.getPercentage(),
                attempt.getCorrectCount(),
                attempt.getTotalQuestions(),
                attempt.getTimeSpentSeconds(),
                attempt.getSubmittedAt(),
                reviews
        );
    }
}
