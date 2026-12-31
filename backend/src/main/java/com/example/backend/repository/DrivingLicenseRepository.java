package com.example.backend.repository;

import com.example.backend.entity.DrivingLicense;
import com.example.backend.entity.LoanApplication;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DrivingLicenseRepository extends JpaRepository<DrivingLicense, Long> {
    Optional<DrivingLicense> findByLoanApplication(LoanApplication loanApplication);
}