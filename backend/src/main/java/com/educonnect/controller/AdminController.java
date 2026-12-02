package com.educonnect.controller;

import com.educonnect.dto.LmsDtos.*;
import com.educonnect.entity.*;
import com.educonnect.repository.*;
import com.educonnect.service.QuizMapper;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepository;
    private final StudyMaterialRepository materialRepository;
    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final QuizRepository quizRepository;
    private final QuizAttemptRepository attemptRepository;
    private final QuizMapper quizMapper;

    public AdminController(
            UserRepository userRepository,
            StudyMaterialRepository materialRepository,
            AssignmentRepository assignmentRepository,
            AssignmentSubmissionRepository submissionRepository,
            QuizRepository quizRepository,
            QuizAttemptRepository attemptRepository,
            QuizMapper quizMapper
    ) {
        this.userRepository = userRepository;
        this.materialRepository = materialRepository;
        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.quizRepository = quizRepository;
        this.attemptRepository = attemptRepository;
        this.quizMapper = quizMapper;
    }

    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewDto> getOverview() {
        List<User> students = userRepository.findAllByRoleOrderByCreatedAtDesc(Role.STUDENT);
        List<StudyMaterial> materials = materialRepository.findAllByOrderByUploadedAtDesc();
        List<Assignment> assignments = assignmentRepository.findAllByOrderByCreatedAtDesc();
        List<AssignmentSubmission> submissions = submissionRepository.findAllByOrderBySubmittedAtDesc();
        List<Quiz> quizzes = quizRepository.findAllByOrderByCreatedAtDesc();
        List<QuizAttempt> attempts = attemptRepository.findAllByStatusOrderBySubmittedAtDesc(AttemptStatus.SUBMITTED);

        long activeStudents = students.stream().filter(s -> s.getStatus() == AccountStatus.ACTIVE).count();
        long publishedQuizzes = quizzes.stream().filter(q -> Boolean.TRUE.equals(q.getPublished())).count();

        List<SubmissionDto> recentSubmissions = submissions.stream().limit(8).map(SubmissionDto::from).toList();
        List<QuizAttemptResultDto> recentResults = attempts.stream().limit(8).map(a -> quizMapper.toAttemptDto(a, false)).toList();

        List<ActivityItemDto> activities = new ArrayList<>();
        materials.stream().limit(5).forEach(m -> activities.add(new ActivityItemDto(
                "mat-" + m.getId(),
                "MATERIAL",
                "Uploaded study material: " + m.getTitle(),
                m.getSubjectName() + " · " + m.getFileName(),
                m.getUploadedAt()
        )));
        assignments.stream().limit(5).forEach(a -> activities.add(new ActivityItemDto(
                "asg-" + a.getId(),
                "ASSIGNMENT",
                "Posted assignment: " + a.getTitle(),
                a.getSubjectName() + " · " + (Boolean.TRUE.equals(a.getPublished()) ? "Published" : "Draft"),
                a.getCreatedAt()
        )));
        submissions.stream().limit(5).forEach(s -> activities.add(new ActivityItemDto(
                "sub-" + s.getId(),
                "SUBMISSION",
                s.getStudent().getFullName() + " submitted " + s.getAssignment().getTitle(),
                s.getAssignment().getSubjectName() + " · " + s.getStatus().name(),
                s.getSubmittedAt()
        )));
        attempts.stream().limit(5).forEach(at -> activities.add(new ActivityItemDto(
                "quiz-" + at.getId(),
                "QUIZ_ATTEMPT",
                at.getStudent().getFullName() + " completed " + at.getQuiz().getTitle(),
                "Score: " + at.getMarksObtained() + "/" + at.getTotalMarks() + " (" + at.getPercentage() + "%)",
                at.getSubmittedAt()
        )));
        students.stream().limit(5).forEach(st -> activities.add(new ActivityItemDto(
                "stu-" + st.getId(),
                "REGISTRATION",
                "New student registered: " + st.getFullName(),
                (st.getRollNumber() != null ? st.getRollNumber() + " · " : "") + (st.getDepartment() != null ? st.getDepartment() : ""),
                st.getCreatedAt()
        )));

        activities.sort(Comparator.comparing(ActivityItemDto::timestamp, Comparator.nullsLast(Comparator.reverseOrder())));
        List<ActivityItemDto> recentActivities = activities.stream().limit(10).toList();

        return ResponseEntity.ok(new AdminOverviewDto(
                students.size(),
                activeStudents,
                materials.size(),
                assignments.size(),
                quizzes.size(),
                publishedQuizzes,
                submissions.size(),
                attempts.size(),
                recentSubmissions,
                recentResults,
                recentActivities
        ));
    }
}
