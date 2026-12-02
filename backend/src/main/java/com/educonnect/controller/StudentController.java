package com.educonnect.controller;

import com.educonnect.dto.LmsDtos.*;
import com.educonnect.entity.AttemptStatus;
import com.educonnect.entity.Role;
import com.educonnect.entity.User;
import com.educonnect.exception.GlobalExceptionHandler.ApiException;
import com.educonnect.repository.AssignmentSubmissionRepository;
import com.educonnect.repository.QuizAttemptRepository;
import com.educonnect.repository.UserRepository;
import com.educonnect.service.QuizMapper;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/students")
@PreAuthorize("hasRole('ADMIN')")
public class StudentController {

    private final UserRepository userRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final QuizAttemptRepository attemptRepository;
    private final QuizMapper quizMapper;

    public StudentController(
            UserRepository userRepository,
            AssignmentSubmissionRepository submissionRepository,
            QuizAttemptRepository attemptRepository,
            QuizMapper quizMapper
    ) {
        this.userRepository = userRepository;
        this.submissionRepository = submissionRepository;
        this.attemptRepository = attemptRepository;
        this.quizMapper = quizMapper;
    }

    @GetMapping
    public ResponseEntity<List<UserDto>> listStudents() {
        return ResponseEntity.ok(
                userRepository.findAllByRoleOrderByCreatedAtDesc(Role.STUDENT).stream()
                        .map(UserDto::from)
                        .toList()
        );
    }

    @GetMapping("/{id}/profile")
    public ResponseEntity<StudentDetailDto> getStudentProfile(@PathVariable Long id) {
        User student = userRepository.findById(id)
                .filter(u -> u.getRole() == Role.STUDENT)
                .orElseThrow(() -> new ApiException("Student account not found.", HttpStatus.NOT_FOUND));

        List<SubmissionDto> submissions = submissionRepository
                .findAllByStudentIdOrderBySubmittedAtDesc(student.getId())
                .stream()
                .map(SubmissionDto::from)
                .toList();

        List<QuizAttemptResultDto> quizResults = attemptRepository
                .findAllByStudentIdAndStatusOrderBySubmittedAtDesc(student.getId(), AttemptStatus.SUBMITTED)
                .stream()
                .map(a -> quizMapper.toAttemptDto(a, false))
                .toList();

        return ResponseEntity.ok(new StudentDetailDto(UserDto.from(student), submissions, quizResults));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserDto> updateStudent(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStudentRequest request
    ) {
        User student = userRepository.findById(id)
                .filter(u -> u.getRole() == Role.STUDENT)
                .orElseThrow(() -> new ApiException("Student account not found.", HttpStatus.NOT_FOUND));

        student.setFullName(request.fullName().trim());
        student.setDepartment(request.department().trim());
        student.setSemester(request.semester().trim());
        student.setStatus(request.status());
        return ResponseEntity.ok(UserDto.from(userRepository.save(student)));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<UserDto> updateStudentStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStatusRequest request
    ) {
        User student = userRepository.findById(id)
                .filter(u -> u.getRole() == Role.STUDENT)
                .orElseThrow(() -> new ApiException("Student account not found.", HttpStatus.NOT_FOUND));

        student.setStatus(request.status());
        return ResponseEntity.ok(UserDto.from(userRepository.save(student)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudent(@PathVariable Long id) {
        User student = userRepository.findById(id)
                .filter(u -> u.getRole() == Role.STUDENT)
                .orElseThrow(() -> new ApiException("Student account not found.", HttpStatus.NOT_FOUND));

        userRepository.delete(student);
        return ResponseEntity.noContent().build();
    }
}
