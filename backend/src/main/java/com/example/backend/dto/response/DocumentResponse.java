package com.example.backend.dto.response;

import java.time.LocalDateTime;

import com.example.backend.entity.Document;
import com.example.backend.enums.DocumentStatus;
import com.example.backend.enums.DocumentType;

public class DocumentResponse {

    private Long documentId;
    private DocumentType documentType;
    private String fileName;
    private DocumentStatus status;
    private LocalDateTime uploadedAt;

    // Convert Document entity into response DTO
    public DocumentResponse(Document document) {

        this.documentId = document.getDocumentId();
        this.documentType = document.getDocumentType();
        this.fileName = document.getFileName();
        this.status = document.getStatus();
        this.uploadedAt = document.getUploadedAt();
    }

    public Long getDocumentId() {
        return documentId;
    }

    public DocumentType getDocumentType() {
        return documentType;
    }

    public String getFileName() {
        return fileName;
    }

    public DocumentStatus getStatus() {
        return status;
    }

    public LocalDateTime getUploadedAt() {
        return uploadedAt;
    }
}