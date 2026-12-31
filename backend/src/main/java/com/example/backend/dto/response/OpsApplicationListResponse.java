package com.example.backend.dto.response;

import java.time.LocalDateTime;

import com.example.backend.enums.ApplicationStatus;

public class OpsApplicationListResponse {

    private Long applicationId;
    private String customerName;
    private String mobile;
    private ApplicationStatus status;
    private LocalDateTime createdAt;

    public OpsApplicationListResponse(
            Long applicationId,
            String customerName,
            String mobile,
            ApplicationStatus status,
            LocalDateTime createdAt) {

        this.applicationId = applicationId;
        this.customerName = customerName;
        this.mobile = mobile;
        this.status = status;
        this.createdAt = createdAt;
    }

    public Long getApplicationId() {
        return applicationId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public String getMobile() {
        return mobile;
    }

    public ApplicationStatus getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}