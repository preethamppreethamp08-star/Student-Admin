package com.educonnect.controller;

import com.educonnect.dto.LmsDtos.GradeSubmissionRequest;
import com.educonnect.dto.LmsDtos.SubmissionDto;
import com.educonnect.entity.AssignmentSubmission;
import com.educonnect.entity.Role;
import com.educonnect.entity.SubmissionStatus;
import com.educonnect.entity.User;
import com.educonnect.exception.GlobalExceptionHandler.ApiException;
import com.educonnect.repository.AssignmentSubmissionRepository;
import com.educonnect.repository.UserRepository;
import com.educonnect.service.FileStorageService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/submissions")
public class SubmissionController {

    private final AssignmentSubmissionRepository submissionRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    public SubmissionController(
            AssignmentSubmissionRepository submissionRepository,
            UserRepository userRepository,
            FileStorageService fileStorageService
    ) {
        this.submissionRepository = submissionRepository;
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<SubmissionDto>> listAllSubmissions() {
        return ResponseEntity.ok(
                submissionRepository.findAllByOrderBySubmittedAtDesc().stream()
                        .map(SubmissionDto::from)
                        .toList()
        );
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<List<SubmissionDto>> listMySubmissions(Authentication authentication) {
        User student = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("Student account not found.", HttpStatus.UNAUTHORIZED));

        return ResponseEntity.ok(
                submissionRepository.findAllByStudentIdOrderBySubmittedAtDesc(student.getId()).stream()
                        .map(SubmissionDto::from)
                        .toList()
        );
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadSubmission(
            @PathVariable Long id,
            Authentication authentication
    ) {
        AssignmentSubmission submission = submissionRepository.findById(id)
                .orElseThrow(() -> new ApiException("Submission not found.", HttpStatus.NOT_FOUND));

        User requester = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("User not found.", HttpStatus.UNAUTHORIZED));

        if (requester.getRole() == Role.STUDENT && !submission.getStudent().getId().equals(requester.getId())) {
            throw new ApiException("You can only download your own assignment submissions.", HttpStatus.FORBIDDEN);
        }

        Resource resource = fileStorageService.loadAsResource(submission.getStorageKey());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + submission.getFileName() + "\"")
                .contentType(MediaType.parseMediaType(submission.getFileType()))
                .body(resource);
    }

    @PutMapping("/{id}/grade")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SubmissionDto> gradeSubmission(
            @PathVariable Long id,
            @Valid @RequestBody GradeSubmissionRequest request
    ) {
        AssignmentSubmission submission = submissionRepository.findById(id)
                .orElseThrow(() -> new ApiException("Submission not found.", HttpStatus.NOT_FOUND));

        Double maxMarks = submission.getAssignment().getMaxMarks();
        if (maxMarks != null && request.marksAwarded() > maxMarks) {
            throw new ApiException(
                    "Marks awarded cannot exceed maximum marks (" + maxMarks + ").",
                    HttpStatus.BAD_REQUEST
            );
        }

        submission.setMarksAwarded(request.marksAwarded());
        submission.setFeedback(request.feedback() != null ? request.feedback().trim() : null);
        submission.setStatus(SubmissionStatus.GRADED);

        return ResponseEntity.ok(SubmissionDto.from(submissionRepository.save(submission)));
    }
}
