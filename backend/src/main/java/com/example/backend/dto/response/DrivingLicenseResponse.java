package com.example.backend.dto.response;

import java.time.LocalDate;

import com.example.backend.entity.DrivingLicense;

public class DrivingLicenseResponse {

    private String licenseNumber;
    private LocalDate issueDate;
    private LocalDate expiryDate;
    private LocalDate dateOfBirth;

    public DrivingLicenseResponse(DrivingLicense dl) {
        this.licenseNumber = dl.getLicenseNumber();
        this.issueDate = dl.getIssueDate();
        this.expiryDate = dl.getExpiryDate();
        this.dateOfBirth = dl.getDateOfBirth();
    }

    public String getLicenseNumber() {
        return licenseNumber;
    }

    public LocalDate getIssueDate() {
        return issueDate;
    }

    public LocalDate getExpiryDate() {
        return expiryDate;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }
}