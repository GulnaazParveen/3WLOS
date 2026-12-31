package com.example.backend.repository;

import com.example.backend.entity.Document;
import com.example.backend.entity.LoanApplication;
import com.example.backend.enums.DocumentType;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findByLoanApplication_ApplicationId(Long applicationId);

    // Find an existing document of a specific type for an application
    Optional<Document> findByLoanApplicationAndDocumentType(
            LoanApplication loanApplication,
            DocumentType documentType
    );

    // Find the latest uploaded document of a specific type
    Optional<Document> findFirstByLoanApplicationAndDocumentTypeOrderByUploadedAtDesc(
            LoanApplication loanApplication,
            DocumentType documentType
    );
}