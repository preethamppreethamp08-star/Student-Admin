package com.educonnect.controller;

import com.educonnect.dto.LmsDtos.AssignmentDto;
import com.educonnect.dto.LmsDtos.SubmissionDto;
import com.educonnect.entity.*;
import com.educonnect.exception.GlobalExceptionHandler.ApiException;
import com.educonnect.repository.AssignmentRepository;
import com.educonnect.repository.AssignmentSubmissionRepository;
import com.educonnect.repository.UserRepository;
import com.educonnect.service.FileStorageService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@RestController
@RequestMapping("/api/assignments")
public class AssignmentController {

    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    public AssignmentController(
            AssignmentRepository assignmentRepository,
            AssignmentSubmissionRepository submissionRepository,
            UserRepository userRepository,
            FileStorageService fileStorageService
    ) {
        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;
    }

    private AssignmentDto toDto(Assignment a) {
        long count = submissionRepository.countByAssignmentId(a.getId());
        return new AssignmentDto(
                a.getId(),
                a.getSubjectName(),
                a.getTitle(),
                a.getDescription(),
                a.getDeadline(),
                a.getMaxMarks(),
                Boolean.TRUE.equals(a.getPublished()),
                a.getAttachmentFileName(),
                a.getAttachmentFileType(),
                a.getAttachmentFileSize(),
                a.getAttachmentStorageKey(),
                a.getCreatedBy().getFullName(),
                a.getCreatedAt(),
                count
        );
    }

    private Instant parseDeadline(String deadlineStr) {
        try {
            return Instant.parse(deadlineStr);
        } catch (Exception ex) {
            return LocalDateTime.parse(deadlineStr).atZone(ZoneId.systemDefault()).toInstant();
        }
    }

    @GetMapping
    public ResponseEntity<List<AssignmentDto>> listAssignments(Authentication authentication) {
        User user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("User not found.", HttpStatus.UNAUTHORIZED));

        List<Assignment> items = user.getRole() == Role.ADMIN
                ? assignmentRepository.findAllByOrderByCreatedAtDesc()
                : assignmentRepository.findAllByPublishedTrueOrderByCreatedAtDesc();

        return ResponseEntity.ok(items.stream().map(this::toDto).toList());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AssignmentDto> createAssignment(
            @RequestParam("subjectName") String subjectName,
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("deadline") String deadlineStr,
            @RequestParam(value = "maxMarks", defaultValue = "100") Double maxMarks,
            @RequestParam(value = "published", defaultValue = "true") Boolean published,
            @RequestParam(value = "attachment", required = false) MultipartFile attachment,
            Authentication authentication
    ) {
        if (!StringUtils.hasText(subjectName) || !StringUtils.hasText(title) || !StringUtils.hasText(description)) {
            throw new ApiException("Subject name, title, and instructions are required.", HttpStatus.BAD_REQUEST);
        }

        User admin = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("Admin account not found.", HttpStatus.UNAUTHORIZED));

        Assignment assignment = new Assignment();
        assignment.setSubjectName(subjectName.trim());
        assignment.setTitle(title.trim());
        assignment.setDescription(description.trim());
        assignment.setDeadline(parseDeadline(deadlineStr));
        assignment.setMaxMarks(maxMarks);
        assignment.setPublished(Boolean.TRUE.equals(published));
        assignment.setCreatedBy(admin);

        if (attachment != null && !attachment.isEmpty()) {
            String key = fileStorageService.storeFile(attachment, FileStorageService.ASSIGNMENT_EXTENSIONS);
            assignment.setAttachmentFileName(attachment.getOriginalFilename());
            assignment.setAttachmentFileType(attachment.getContentType() != null ? attachment.getContentType() : "application/octet-stream");
            assignment.setAttachmentFileSize(attachment.getSize());
            assignment.setAttachmentStorageKey(key);
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(assignmentRepository.save(assignment)));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AssignmentDto> updateAssignment(
            @PathVariable Long id,
            @RequestParam("subjectName") String subjectName,
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("deadline") String deadlineStr,
            @RequestParam(value = "maxMarks", defaultValue = "100") Double maxMarks,
            @RequestParam(value = "published", defaultValue = "true") Boolean published,
            @RequestParam(value = "attachment", required = false) MultipartFile attachment
    ) {
        if (!StringUtils.hasText(subjectName) || !StringUtils.hasText(title) || !StringUtils.hasText(description)) {
            throw new ApiException("Subject name, title, and instructions are required.", HttpStatus.BAD_REQUEST);
        }

        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ApiException("Assignment not found.", HttpStatus.NOT_FOUND));

        assignment.setSubjectName(subjectName.trim());
        assignment.setTitle(title.trim());
        assignment.setDescription(description.trim());
        assignment.setDeadline(parseDeadline(deadlineStr));
        assignment.setMaxMarks(maxMarks);
        assignment.setPublished(Boolean.TRUE.equals(published));

        if (attachment != null && !attachment.isEmpty()) {
            String newKey = fileStorageService.storeFile(attachment, FileStorageService.ASSIGNMENT_EXTENSIONS);
            if (assignment.getAttachmentStorageKey() != null) {
                fileStorageService.deleteFile(assignment.getAttachmentStorageKey());
            }
            assignment.setAttachmentFileName(attachment.getOriginalFilename());
            assignment.setAttachmentFileType(attachment.getContentType() != null ? attachment.getContentType() : "application/octet-stream");
            assignment.setAttachmentFileSize(attachment.getSize());
            assignment.setAttachmentStorageKey(newKey);
        }

        return ResponseEntity.ok(toDto(assignmentRepository.save(assignment)));
    }

    @PatchMapping("/{id}/toggle-publish")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AssignmentDto> togglePublish(@PathVariable Long id) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ApiException("Assignment not found.", HttpStatus.NOT_FOUND));
        assignment.setPublished(!Boolean.TRUE.equals(assignment.getPublished()));
        return ResponseEntity.ok(toDto(assignmentRepository.save(assignment)));
    }

    @GetMapping("/{id}/attachment")
    public ResponseEntity<Resource> downloadAttachment(@PathVariable Long id, Authentication authentication) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ApiException("Assignment not found.", HttpStatus.NOT_FOUND));

        User requester = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("User not found.", HttpStatus.UNAUTHORIZED));

        if (requester.getRole() == Role.STUDENT && !Boolean.TRUE.equals(assignment.getPublished())) {
            throw new ApiException("Assignment is not currently published.", HttpStatus.FORBIDDEN);
        }

        if (assignment.getAttachmentStorageKey() == null) {
            throw new ApiException("No attachment for this assignment.", HttpStatus.NOT_FOUND);
        }

        Resource resource = fileStorageService.loadAsResource(assignment.getAttachmentStorageKey());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + assignment.getAttachmentFileName() + "\"")
                .contentType(MediaType.parseMediaType(assignment.getAttachmentFileType()))
                .body(resource);
    }

    @PostMapping(value = "/{id}/submit", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<SubmissionDto> submitAssignment(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "notes", required = false) String notes,
            Authentication authentication
    ) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ApiException("Assignment not found.", HttpStatus.NOT_FOUND));

        if (!Boolean.TRUE.equals(assignment.getPublished())) {
            throw new ApiException("This assignment is not published for submissions.", HttpStatus.FORBIDDEN);
        }

        User student = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("Student account not found.", HttpStatus.UNAUTHORIZED));

        String storageKey = fileStorageService.storeFile(file, FileStorageService.ASSIGNMENT_EXTENSIONS);
        Instant now = Instant.now();
        SubmissionStatus status = now.isAfter(assignment.getDeadline())
                ? SubmissionStatus.LATE
                : SubmissionStatus.SUBMITTED;

        AssignmentSubmission submission = submissionRepository
                .findByAssignmentIdAndStudentId(id, student.getId())
                .orElseGet(AssignmentSubmission::new);

        if (submission.getStorageKey() != null) {
            fileStorageService.deleteFile(submission.getStorageKey());
        }

        submission.setAssignment(assignment);
        submission.setStudent(student);
        submission.setFileName(file.getOriginalFilename() != null ? file.getOriginalFilename() : "submission");
        submission.setFileType(file.getContentType() != null ? file.getContentType() : "application/octet-stream");
        submission.setFileSize(file.getSize());
        submission.setStorageKey(storageKey);
        submission.setNotes(notes != null ? notes.trim() : null);
        submission.setStatus(status);
        submission.setSubmittedAt(now);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(SubmissionDto.from(submissionRepository.save(submission)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteAssignment(@PathVariable Long id) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ApiException("Assignment not found.", HttpStatus.NOT_FOUND));

        if (assignment.getAttachmentStorageKey() != null) {
            fileStorageService.deleteFile(assignment.getAttachmentStorageKey());
        }
        assignment.getSubmissions().forEach(s -> fileStorageService.deleteFile(s.getStorageKey()));
        assignmentRepository.delete(assignment);
        return ResponseEntity.noContent().build();
    }
}
