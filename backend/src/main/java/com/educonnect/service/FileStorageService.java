package com.educonnect.service;

import com.educonnect.exception.GlobalExceptionHandler.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path uploadRoot;

    public static final Set<String> MATERIAL_EXTENSIONS = Set.of(
            ".pdf", ".ppt", ".pptx", ".doc", ".docx"
    );
    public static final Set<String> ASSIGNMENT_EXTENSIONS = Set.of(
            ".pdf", ".ppt", ".pptx", ".doc", ".docx", ".txt", ".zip"
    );

    public FileStorageService(@Value("${educonnect.storage.upload-dir}") String uploadDir) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadRoot);
        } catch (IOException ex) {
            throw new RuntimeException("Could not initialize local file storage directory", ex);
        }
    }

    public String storeFile(MultipartFile file, Set<String> allowedExtensions) {
        if (file == null || file.isEmpty()) {
            throw new ApiException("Uploaded file cannot be empty.", HttpStatus.BAD_REQUEST);
        }
        String originalName = StringUtils.cleanPath(
                file.getOriginalFilename() != null ? file.getOriginalFilename() : "document"
        );
        String ext = "";
        int dotIdx = originalName.lastIndexOf('.');
        if (dotIdx >= 0) {
            ext = originalName.substring(dotIdx).toLowerCase();
        }
        if (!allowedExtensions.contains(ext)) {
            throw new ApiException("Unsupported file extension: " + ext, HttpStatus.BAD_REQUEST);
        }

        String storageKey = UUID.randomUUID() + ext;
        Path targetLocation = this.uploadRoot.resolve(storageKey).normalize();
        if (!targetLocation.startsWith(this.uploadRoot)) {
            throw new ApiException("Invalid file path.", HttpStatus.BAD_REQUEST);
        }

        try {
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
            return storageKey;
        } catch (IOException ex) {
            throw new ApiException("Failed to store file on local disk.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    public Resource loadAsResource(String storageKey) {
        try {
            Path filePath = this.uploadRoot.resolve(storageKey).normalize();
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            }
            throw new ApiException("File not found on server storage.", HttpStatus.NOT_FOUND);
        } catch (MalformedURLException ex) {
            throw new ApiException("Invalid file storage path.", HttpStatus.NOT_FOUND);
        }
    }

    public void deleteFile(String storageKey) {
        if (storageKey == null || storageKey.isBlank()) return;
        try {
            Path filePath = this.uploadRoot.resolve(storageKey).normalize();
            Files.deleteIfExists(filePath);
        } catch (IOException ignored) {
        }
    }
}
