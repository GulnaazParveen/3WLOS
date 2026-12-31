package com.example.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.backend.entity.LoanApplication;

import java.util.List;


public interface LoanApplicationRepository
        extends JpaRepository<LoanApplication, Long> {

        List<LoanApplication> findByCreatedBy_UserIdOrderByCreatedAtDesc(
            Long userId);

         // Fetch all applications for OPS
    List<LoanApplication> findAllByOrderByCreatedAtDesc();
}