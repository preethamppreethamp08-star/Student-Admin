package com.educonnect.controller;

import com.educonnect.dto.LmsDtos.StudyMaterialDto;
import com.educonnect.entity.StudyMaterial;
import com.educonnect.entity.User;
import com.educonnect.exception.GlobalExceptionHandler.ApiException;
import com.educonnect.repository.StudyMaterialRepository;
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

import java.util.List;

@RestController
@RequestMapping("/api/materials")
public class MaterialController {

    private final StudyMaterialRepository materialRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    public MaterialController(
            StudyMaterialRepository materialRepository,
            UserRepository userRepository,
            FileStorageService fileStorageService
    ) {
        this.materialRepository = materialRepository;
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping
    public ResponseEntity<List<StudyMaterialDto>> listMaterials() {
        return ResponseEntity.ok(
                materialRepository.findAllByOrderByUploadedAtDesc().stream()
                        .map(StudyMaterialDto::from)
                        .toList()
        );
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<StudyMaterialDto> uploadMaterial(
            @RequestParam("subjectName") String subjectName,
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("file") MultipartFile file,
            Authentication authentication
    ) {
        if (!StringUtils.hasText(subjectName) || !StringUtils.hasText(title) || !StringUtils.hasText(description)) {
            throw new ApiException("Subject name, title, and description are required.", HttpStatus.BAD_REQUEST);
        }

        User admin = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ApiException("Admin account not found.", HttpStatus.UNAUTHORIZED));

        String storageKey = fileStorageService.storeFile(file, FileStorageService.MATERIAL_EXTENSIONS);

        StudyMaterial material = new StudyMaterial();
        material.setSubjectName(subjectName.trim());
        material.setTitle(title.trim());
        material.setDescription(description.trim());
        material.setFileName(file.getOriginalFilename() != null ? file.getOriginalFilename() : "material");
        material.setFileType(file.getContentType() != null ? file.getContentType() : "application/octet-stream");
        material.setFileSize(file.getSize());
        material.setStorageKey(storageKey);
        material.setUploadedBy(admin);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(StudyMaterialDto.from(materialRepository.save(material)));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<StudyMaterialDto> updateMaterial(
            @PathVariable Long id,
            @RequestParam("subjectName") String subjectName,
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam(value = "file", required = false) MultipartFile file
    ) {
        if (!StringUtils.hasText(subjectName) || !StringUtils.hasText(title) || !StringUtils.hasText(description)) {
            throw new ApiException("Subject name, title, and description are required.", HttpStatus.BAD_REQUEST);
        }

        StudyMaterial material = materialRepository.findById(id)
                .orElseThrow(() -> new ApiException("Study material not found.", HttpStatus.NOT_FOUND));

        material.setSubjectName(subjectName.trim());
        material.setTitle(title.trim());
        material.setDescription(description.trim());

        if (file != null && !file.isEmpty()) {
            String newStorageKey = fileStorageService.storeFile(file, FileStorageService.MATERIAL_EXTENSIONS);
            fileStorageService.deleteFile(material.getStorageKey());
            material.setFileName(file.getOriginalFilename() != null ? file.getOriginalFilename() : "material");
            material.setFileType(file.getContentType() != null ? file.getContentType() : "application/octet-stream");
            material.setFileSize(file.getSize());
            material.setStorageKey(newStorageKey);
        }

        return ResponseEntity.ok(StudyMaterialDto.from(materialRepository.save(material)));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadMaterial(@PathVariable Long id) {
        StudyMaterial material = materialRepository.findById(id)
                .orElseThrow(() -> new ApiException("Study material not found.", HttpStatus.NOT_FOUND));

        Resource resource = fileStorageService.loadAsResource(material.getStorageKey());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + material.getFileName() + "\"")
                .contentType(MediaType.parseMediaType(material.getFileType()))
                .body(resource);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteMaterial(@PathVariable Long id) {
        StudyMaterial material = materialRepository.findById(id)
                .orElseThrow(() -> new ApiException("Study material not found.", HttpStatus.NOT_FOUND));

        fileStorageService.deleteFile(material.getStorageKey());
        materialRepository.delete(material);
        return ResponseEntity.noContent().build();
    }
}
