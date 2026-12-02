package com.educonnect.dto;

import com.educonnect.entity.*;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public class LmsDtos {

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password,
            Role expectedRole
    ) {}

    public record AdminSetupStatusResponse(
            boolean adminInitialized,
            boolean setupKeyRequired,
            boolean setupKeyConfigured
    ) {}

    public record InitialAdminSetupRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8) String password,
            @NotBlank String setupKey
    ) {}

    public record StudentRegisterRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6) String password,
            @NotBlank String rollNumber,
            @NotBlank String department,
            @NotBlank String semester
    ) {}

    public record AdminRegisterRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String adminId,
            @NotBlank String department,
            @NotBlank @Size(min = 6) String password
    ) {}

    public record UserDto(
            Long id,
            String fullName,
            String email,
            Role role,
            AccountStatus status,
            String rollNumber,
            String adminId,
            String department,
            String semester,
            Instant createdAt
    ) {
        public static UserDto from(User u) {
            return new UserDto(
                    u.getId(),
                    u.getFullName(),
                    u.getEmail(),
                    u.getRole(),
                    u.getStatus(),
                    u.getRollNumber(),
                    u.getAdminId(),
                    u.getDepartment(),
                    u.getSemester(),
                    u.getCreatedAt()
            );
        }
    }

    public record AuthResponse(String token, String tokenType, UserDto user) {}

    public record StudyMaterialDto(
            Long id,
            String subjectName,
            String title,
            String description,
            String fileName,
            String fileType,
            Long fileSize,
            String fileId,
            String uploadedByName,
            Instant uploadedAt
    ) {
        public static StudyMaterialDto from(StudyMaterial m) {
            return new StudyMaterialDto(
                    m.getId(),
                    m.getSubjectName(),
                    m.getTitle(),
                    m.getDescription(),
                    m.getFileName(),
                    m.getFileType(),
                    m.getFileSize(),
                    m.getStorageKey(),
                    m.getUploadedBy().getFullName(),
                    m.getUploadedAt()
            );
        }
    }

    public record AssignmentDto(
            Long id,
            String subjectName,
            String title,
            String description,
            Instant deadline,
            Double maxMarks,
            Boolean published,
            String attachmentFileName,
            String attachmentFileType,
            Long attachmentFileSize,
            String attachmentFileId,
            String createdByName,
            Instant createdAt,
            long submissionCount
    ) {}

    public record SubmissionDto(
            Long id,
            Long assignmentId,
            String assignmentTitle,
            String subjectName,
            Long studentId,
            String studentName,
            String studentRollNumber,
            String fileName,
            String fileType,
            Long fileSize,
            String fileId,
            String notes,
            SubmissionStatus status,
            Double marksAwarded,
            String feedback,
            Instant submittedAt
    ) {
        public static SubmissionDto from(AssignmentSubmission s) {
            return new SubmissionDto(
                    s.getId(),
                    s.getAssignment().getId(),
                    s.getAssignment().getTitle(),
                    s.getAssignment().getSubjectName(),
                    s.getStudent().getId(),
                    s.getStudent().getFullName(),
                    s.getStudent().getRollNumber(),
                    s.getFileName(),
                    s.getFileType(),
                    s.getFileSize(),
                    s.getStorageKey(),
                    s.getNotes(),
                    s.getStatus(),
                    s.getMarksAwarded(),
                    s.getFeedback(),
                    s.getSubmittedAt()
            );
        }
    }

    public record GradeSubmissionRequest(
            @NotNull @Min(0) Double marksAwarded,
            String feedback
    ) {}

    public record QuizQuestionInputDto(
            Long id,
            @NotBlank String questionText,
            @NotBlank String optionA,
            @NotBlank String optionB,
            @NotBlank String optionC,
            @NotBlank String optionD,
            @NotNull @Min(0) @Max(3) Integer correctOptionIndex,
            @NotNull @Positive Double marks
    ) {}

    public record CreateQuizRequest(
            @NotBlank String subjectName,
            @NotBlank String title,
            @NotBlank String description,
            @NotNull @Positive Integer durationMinutes,
            @NotNull @Positive Double totalMarks,
            @NotNull Boolean published,
            Boolean allowRetake,
            @NotEmpty List<QuizQuestionInputDto> questions
    ) {}

    public record QuizDto(
            Long id,
            String subjectName,
            String title,
            String description,
            Integer durationMinutes,
            Double totalMarks,
            int questionCount,
            Boolean published,
            Boolean allowRetake,
            String createdByName,
            Instant createdAt,
            List<QuizQuestionInputDto> questions
    ) {}

    public record QuizQuestionStudentDto(
            Long id,
            String questionText,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            Double marks
    ) {}

    public record QuizStartResponse(
            QuizDto quiz,
            List<QuizQuestionStudentDto> questions,
            long remainingSeconds,
            Instant startedAt
    ) {}

    public record QuizSubmitRequest(
            @NotNull Map<Long, Integer> answers,
            @NotNull @Min(0) Integer timeSpentSeconds
    ) {}

    public record QuizQuestionReviewDto(
            Long id,
            String questionText,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            Integer selectedOptionIndex,
            Integer correctOptionIndex,
            Boolean isCorrect,
            Double marks,
            Double marksEarned
    ) {}

    public record QuizAttemptResultDto(
            Long id,
            Long quizId,
            String quizTitle,
            String subjectName,
            Long studentId,
            String studentName,
            String studentRollNumber,
            Double marksObtained,
            Double totalMarks,
            Double percentage,
            Integer correctCount,
            Integer totalQuestions,
            Integer timeSpentSeconds,
            Instant submittedAt,
            List<QuizQuestionReviewDto> reviews
    ) {}

    public record UpdateStudentRequest(
            @NotBlank String fullName,
            @NotBlank String department,
            @NotBlank String semester,
            @NotNull AccountStatus status
    ) {}

    public record UpdateStatusRequest(@NotNull AccountStatus status) {}

    public record StudentDetailDto(
            UserDto student,
            List<SubmissionDto> submissions,
            List<QuizAttemptResultDto> quizResults
    ) {}

    public record ActivityItemDto(
            String id,
            String type,
            String title,
            String subtitle,
            Instant timestamp
    ) {}

    public record AdminOverviewDto(
            long totalStudents,
            long activeStudents,
            long totalMaterials,
            long totalAssignments,
            long totalQuizzes,
            long publishedQuizzes,
            long totalSubmissions,
            long totalQuizAttempts,
            List<SubmissionDto> recentSubmissions,
            List<QuizAttemptResultDto> recentQuizResults,
            List<ActivityItemDto> recentActivities
    ) {}
}
