
package com.example.backend.dto.response;

import com.example.backend.enums.MandateStatus;
import java.time.LocalDateTime;

public class MandateStatusResponse {

    private Long applicationId;
    private String mandateReference;
    private MandateStatus status;
    private String message;

    // Demo OTP is returned only when development mode is enabled.
    private String demoOtp;

    // NEW: Expiry time of the customer mandate link.
    // This is separate from OTP expiry.
    private LocalDateTime mandateExpiresAt;

    // Number of incorrect OTP submissions so far.
    private int failedAttempts;

    // Number of incorrect attempts still available.
    private int attemptsRemaining;

    public MandateStatusResponse(
            Long applicationId,
            String mandateReference,
            MandateStatus status,
            String message) {

        this(applicationId, mandateReference, status, message, null, 0);
    }

    // Constructor used by MandateService.
    public MandateStatusResponse(
            Long applicationId,
            String mandateReference,
            MandateStatus status,
            String message,
            String demoOtp,
            int failedAttempts) {

        this.applicationId = applicationId;
        this.mandateReference = mandateReference;
        this.status = status;
        this.message = message;
        this.demoOtp = demoOtp;
        this.failedAttempts = failedAttempts;
        // There are only three incorrect OTP attempts allowed.
        this.attemptsRemaining = Math.max(0, 3 - failedAttempts);
    }

    public Long getApplicationId() {
        return applicationId;
    }

    public String getMandateReference() {
        return mandateReference;
    }

    public MandateStatus getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }

    public String getDemoOtp() {
        return demoOtp;
    }

    public int getFailedAttempts() {
        return failedAttempts;
    }

    public int getAttemptsRemaining() {
        return attemptsRemaining;
    }

    public LocalDateTime getMandateExpiresAt() {
        return mandateExpiresAt;
    }

    public void setMandateExpiresAt(LocalDateTime mandateExpiresAt) {
        this.mandateExpiresAt = mandateExpiresAt;
    }
}
