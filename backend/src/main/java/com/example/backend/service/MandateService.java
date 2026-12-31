
package com.example.backend.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.dto.response.CreateMandateResponse;
import com.example.backend.dto.response.MandateStatusResponse;
import com.example.backend.entity.AppUser;
import com.example.backend.entity.BankDetails;
import com.example.backend.entity.LoanApplication;
import com.example.backend.entity.Mandate;
import com.example.backend.enums.ApplicationStage;
import com.example.backend.enums.MandateStatus;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.BankDetailsRepository;
import com.example.backend.repository.LoanApplicationRepository;
import com.example.backend.repository.MandateRepository;

@Service
@Transactional
public class MandateService {

        private final LoanApplicationRepository loanApplicationRepository;
        private final BankDetailsRepository bankDetailsRepository;
        private final MandateRepository mandateRepository;
        private final AppUserRepository appUserRepository;

        // Generates secure random customer tokens and OTPs.
        private final SecureRandom secureRandom = new SecureRandom();

        // Customer frontend URL.
        @Value("${app.frontend-base-url:http://localhost:3000}")
        private String frontendBaseUrl;

        // Demo OTP is returned only when explicitly enabled.
        @Value("${app.mandate.expose-demo-otp:false}")
        private boolean exposeDemoOtp;

        // Mandate customer link validity: 5 minutes by default.
        @Value("${app.mandate.link-validity-minutes:5}")
        private long mandateLinkValidityMinutes;

        // OTP validity: 2 minutes by default.
        @Value("${app.mandate.otp-validity-minutes:2}")
        private long otpValidityMinutes;

        public MandateService(
                        LoanApplicationRepository loanApplicationRepository,
                        BankDetailsRepository bankDetailsRepository,
                        MandateRepository mandateRepository,
                        AppUserRepository appUserRepository) {

                this.loanApplicationRepository = loanApplicationRepository;
                this.bankDetailsRepository = bankDetailsRepository;
                this.mandateRepository = mandateRepository;
                this.appUserRepository = appUserRepository;
        }

        // =========================================================
        // COMMON: GET LOGGED-IN USER AND CHECK APPLICATION OWNERSHIP
        // =========================================================

        private AppUser getLoggedInUser() {

                String loginId = SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                                .getName();

                return appUserRepository.findByLoginId(loginId)
                                .orElseThrow(() -> new IllegalStateException(
                                                "Logged-in user not found"));
        }

        // Only the FO who created the application can manage its mandate.
        private void validateApplicationOwnership(LoanApplication application) {

                AppUser loggedInUser = getLoggedInUser();

                if (application.getCreatedBy() == null
                                || !application.getCreatedBy().getUserId()
                                                .equals(loggedInUser.getUserId())) {

                        throw new AccessDeniedException(
                                        "You are not authorized to access this application");
                }
        }

        // =========================================================
        // 1. CREATE A NEW MANDATE ATTEMPT
        // =========================================================

        public CreateMandateResponse createMandate(Long applicationId) {

                LoanApplication application = loanApplicationRepository
                                .findById(applicationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Application not found: " + applicationId));

                // Verify that the logged-in FO owns this application.
                validateApplicationOwnership(application);

                // Mandate is allowed only at this stage.
                if (application.getCurrentStage() != ApplicationStage.REVIEW_AND_CONSENT) {

                        throw new IllegalStateException(
                                        "Application must be at REVIEW_AND_CONSENT stage");
                }

                // Bank details must exist.
                BankDetails bankDetails = bankDetailsRepository
                                .findByLoanApplication(application)
                                .orElseThrow(() -> new IllegalStateException(
                                                "Please save bank details before initiating mandate"));

                if (bankDetails.getLoanApplication() == null) {
                        throw new IllegalStateException("Valid bank details are required");
                }

                // A fresh mandate is allowed only for a Bank Details correction
                // sent back by OPS. Normal flow still blocks duplicate completion.
                boolean isBankCorrection = application
                                .getStatus() == com.example.backend.enums.ApplicationStatus.SENT_BACK
                                && application.getReturnedStage() == ApplicationStage.REVIEW_AND_CONSENT;

                boolean completed = mandateRepository
                                .existsByLoanApplicationAndStatus(
                                                application,
                                                MandateStatus.COMPLETED);

                if (completed && !isBankCorrection) {
                        throw new IllegalStateException(
                                        "Mandate is already completed for this application");
                }

                // Check the latest attempt.
                Mandate latestMandate = mandateRepository
                                .findTopByLoanApplicationOrderByCreatedAtDesc(application)
                                .orElse(null);

                if (latestMandate != null) {

                        // Mark the latest link expired if its validity has ended.
                        updateMandateExpiry(latestMandate);

                        // An active mandate blocks another attempt.
                        if (latestMandate.getStatus() == MandateStatus.INITIATED
                                        || latestMandate.getStatus() == MandateStatus.OTP_PENDING) {

                                throw new IllegalStateException(
                                                "An active mandate already exists. "
                                                                + "Please wait until its 5-minute validity expires.");
                        }
                }

                // FAILED or EXPIRED attempts allow a fresh mandate.

                // Generate a secure customer token.
                String rawToken = generateSecureToken();

                // Store only the token hash.
                String tokenHash = hash(rawToken);

                // Create a new mandate attempt.
                Mandate mandate = new Mandate();

                mandate.setLoanApplication(application);

                mandate.setMandateReference(
                                "MND-" + UUID.randomUUID()
                                                .toString()
                                                .replace("-", "")
                                                .substring(0, 12)
                                                .toUpperCase());

                mandate.setCustomerTokenHash(tokenHash);
                mandate.setStatus(MandateStatus.INITIATED);
                mandate.setFailedAttempts(0);

                LocalDateTime now = LocalDateTime.now();

                // Customer link expires after configured validity.
                mandate.setMandateExpiresAt(
                                now.plusMinutes(mandateLinkValidityMinutes));

                mandate.setCreatedAt(now);
                mandate.setUpdatedAt(now);

                // Save the mandate and force Hibernate to execute INSERT immediately.
                Mandate savedMandate = mandateRepository.saveAndFlush(mandate);

                // Check whether expiry value is available in Java after saving.
                System.out.println("========== MANDATE DEBUG ==========");
                System.out.println("Mandate ID: " + savedMandate.getMandateId());
                System.out.println("Mandate Reference: " + savedMandate.getMandateReference());
                System.out.println("Mandate Status: " + savedMandate.getStatus());
                System.out.println("Mandate Expiry: " + savedMandate.getMandateExpiresAt());
                System.out.println("====================================");

                // Build customer action link.
                String baseUrl = frontendBaseUrl.replaceAll("/+$", "");

                String customerActionLink = baseUrl + "/mandate/" + rawToken;

                return new CreateMandateResponse(
                                mandate.getMandateId(),
                                applicationId,
                                mandate.getMandateReference(),
                                mandate.getStatus(),
                                customerActionLink,
                                "Mandate initiated successfully. Link valid for "
                                                + mandateLinkValidityMinutes + " minutes.");
        }

        // =========================================================
        // 2. SEND / RESEND OTP
        // =========================================================

        public MandateStatusResponse sendOtp(String rawToken) {

                Mandate mandate = findMandateByToken(rawToken);

                // Check customer link expiry before sending OTP.
                updateMandateExpiry(mandate);

                if (mandate.getStatus() == MandateStatus.EXPIRED) {
                        return toStatusResponse(
                                        mandate,
                                        "Mandate link expired. Please create a fresh mandate.");
                }

                if (mandate.getStatus() == MandateStatus.COMPLETED) {
                        throw new IllegalStateException("Mandate is already completed");
                }

                if (mandate.getStatus() == MandateStatus.FAILED) {
                        throw new IllegalStateException(
                                        "Mandate failed. Please create a new mandate.");
                }

                // Maximum three incorrect OTP attempts.
                if (mandate.getFailedAttempts() >= 3) {

                        failMandate(mandate);

                        return toStatusResponse(
                                        mandate,
                                        "Maximum OTP attempts reached. Please create a new mandate.");
                }

                // OTP expiry does not expire the mandate link.
                // Customer can request another OTP while the link is valid.
                if (mandate.getOtpExpiresAt() != null
                                && !mandate.getOtpExpiresAt().isAfter(LocalDateTime.now())) {

                        mandate.setOtpHash(null);
                        mandate.setOtpExpiresAt(null);
                        mandate.setStatus(MandateStatus.INITIATED);
                }

                // Generate a six-digit OTP.
                String otp = String.format(
                                "%06d",
                                secureRandom.nextInt(1_000_000));

                // Store only OTP hash.
                mandate.setOtpHash(hash(otp));

                // OTP is valid for configured 2 minutes.
                mandate.setOtpExpiresAt(
                                LocalDateTime.now().plusMinutes(otpValidityMinutes));

                mandate.setStatus(MandateStatus.OTP_PENDING);
                mandate.setUpdatedAt(LocalDateTime.now());

                // Do not reset failed attempts on resend.
                mandateRepository.save(mandate);

                if (exposeDemoOtp) {
                        System.out.println(
                                        "[DEMO ONLY] OTP for mandate "
                                                        + mandate.getMandateReference()
                                                        + " = " + otp);
                }

                String responseOtp = exposeDemoOtp ? otp : null;

                return toStatusResponse(
                                mandate,
                                "OTP generated successfully. Valid for "
                                                + otpValidityMinutes + " minutes.",
                                responseOtp);
        }

        // =========================================================
        // 3. VERIFY CUSTOMER OTP
        // =========================================================

        public MandateStatusResponse verifyOtp(
                        String rawToken,
                        String submittedOtp) {

                Mandate mandate = findMandateByToken(rawToken);

                // Link expiry takes priority over OTP verification.
                updateMandateExpiry(mandate);

                if (mandate.getStatus() == MandateStatus.EXPIRED) {
                        return toStatusResponse(
                                        mandate,
                                        "Mandate link expired. Please create a fresh mandate.");
                }

                if (mandate.getStatus() == MandateStatus.COMPLETED) {
                        throw new IllegalStateException("Mandate is already completed");
                }

                if (mandate.getStatus() == MandateStatus.FAILED) {
                        throw new IllegalStateException(
                                        "Mandate is no longer active. Please create a new mandate.");
                }

                if (mandate.getStatus() != MandateStatus.OTP_PENDING
                                || mandate.getOtpHash() == null
                                || mandate.getOtpExpiresAt() == null) {

                        throw new IllegalStateException(
                                        "Please request an OTP before verification");
                }

                // Check the independent 2-minute OTP validity.
                if (!mandate.getOtpExpiresAt().isAfter(LocalDateTime.now())) {

                        mandate.setOtpHash(null);
                        mandate.setOtpExpiresAt(null);
                        mandate.setStatus(MandateStatus.INITIATED);
                        mandate.setUpdatedAt(LocalDateTime.now());

                        mandateRepository.save(mandate);

                        return toStatusResponse(
                                        mandate,
                                        "OTP expired. Please request a new OTP.");
                }

                if (mandate.getFailedAttempts() >= 3) {

                        failMandate(mandate);

                        return toStatusResponse(
                                        mandate,
                                        "Maximum OTP attempts reached. Please create a new mandate.");
                }

                // Compare submitted OTP hash with stored OTP hash.
                String submittedOtpHash = hash(submittedOtp);

                boolean otpMatches = MessageDigest.isEqual(
                                mandate.getOtpHash().getBytes(StandardCharsets.UTF_8),
                                submittedOtpHash.getBytes(StandardCharsets.UTF_8));

                if (!otpMatches) {

                        // Count incorrect OTP attempts.
                        mandate.setFailedAttempts(
                                        mandate.getFailedAttempts() + 1);

                        mandate.setUpdatedAt(LocalDateTime.now());

                        // Third incorrect attempt marks mandate FAILED.
                        if (mandate.getFailedAttempts() >= 3) {

                                failMandate(mandate);

                                return toStatusResponse(
                                                mandate,
                                                "Incorrect OTP. Maximum attempts reached. "
                                                                + "Please create a new mandate.");
                        }

                        mandateRepository.save(mandate);

                        return toStatusResponse(
                                        mandate,
                                        "Incorrect OTP. Attempts remaining: "
                                                        + (3 - mandate.getFailedAttempts()));
                }

                // Correct OTP: complete the mandate.
                mandate.setStatus(MandateStatus.COMPLETED);
                mandate.setOtpVerifiedAt(LocalDateTime.now());

                // Clear OTP secrets after successful verification.
                mandate.setOtpHash(null);
                mandate.setOtpExpiresAt(null);

                mandate.setUpdatedAt(LocalDateTime.now());

                mandateRepository.save(mandate);

                // Move application to KFS and Agreement.
                // Move application to KFS and Agreement.
                LoanApplication application = mandate.getLoanApplication();

                application.setCurrentStage(
                                ApplicationStage.KFS_AND_AGREEMENT);

                // Mark Bank & Mandate correction complete only after
                // successful mandate verification.
                if (application.getStatus() == com.example.backend.enums.ApplicationStatus.SENT_BACK
                                && application.getReturnedStage() == ApplicationStage.REVIEW_AND_CONSENT) {

                        application.setCorrectionCompleted(true);
                }

                loanApplicationRepository.save(application);
                return toStatusResponse(
                                mandate,
                                "Mandate completed successfully. "
                                                + "Application moved to KFS_AND_AGREEMENT.");
        }

        // =========================================================
        // 4. CHECK MANDATE LINK EXPIRY
        // =========================================================

        private void updateMandateExpiry(Mandate mandate) {

                // Completed, failed and already expired mandates
                // should not be modified.
                if (mandate.getStatus() == MandateStatus.COMPLETED
                                || mandate.getStatus() == MandateStatus.FAILED
                                || mandate.getStatus() == MandateStatus.EXPIRED) {
                        return;
                }

                LocalDateTime expiryTime = mandate.getMandateExpiresAt();

                // FIX: Handle old mandate records where expiry is NULL.
                // Calculate expiry using createdAt + configured validity.
                if (expiryTime == null) {

                        expiryTime = mandate.getCreatedAt()
                                        .plusMinutes(mandateLinkValidityMinutes);

                        mandate.setMandateExpiresAt(expiryTime);
                }

                // If validity has ended, expire the mandate.
                if (!expiryTime.isAfter(LocalDateTime.now())) {

                        expireMandate(mandate);
                }
        }

        // =========================================================
        // 5. MARK MANDATE EXPIRED
        // =========================================================

        private void expireMandate(Mandate mandate) {

                mandate.setStatus(MandateStatus.EXPIRED);

                // Clear any OTP associated with this expired link.
                mandate.setOtpHash(null);
                mandate.setOtpExpiresAt(null);

                mandate.setUpdatedAt(LocalDateTime.now());

                mandateRepository.save(mandate);
        }

        // =========================================================
        // 6. MARK MANDATE FAILED
        // =========================================================

        private void failMandate(Mandate mandate) {

                mandate.setStatus(MandateStatus.FAILED);

                mandate.setOtpHash(null);
                mandate.setOtpExpiresAt(null);

                mandate.setUpdatedAt(LocalDateTime.now());

                mandateRepository.save(mandate);
        }

        // =========================================================
        // 7. FIND MANDATE USING CUSTOMER TOKEN
        // =========================================================

        private Mandate findMandateByToken(String rawToken) {

                if (rawToken == null || rawToken.isBlank()) {
                        throw new IllegalArgumentException(
                                        "Customer action token is required");
                }

                String tokenHash = hash(rawToken);

                return mandateRepository
                                .findByCustomerTokenHash(tokenHash)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Invalid customer action link"));
        }

        // =========================================================
        // 8. GENERATE SECURE CUSTOMER TOKEN
        // =========================================================

        private String generateSecureToken() {

                byte[] tokenBytes = new byte[32];
                secureRandom.nextBytes(tokenBytes);

                return Base64.getUrlEncoder()
                                .withoutPadding()
                                .encodeToString(tokenBytes);
        }

        // =========================================================
        // 9. HASH TOKEN / OTP USING SHA-256
        // =========================================================

        private String hash(String value) {

                try {
                        MessageDigest digest = MessageDigest.getInstance("SHA-256");

                        byte[] hashBytes = digest.digest(
                                        value.getBytes(StandardCharsets.UTF_8));

                        StringBuilder hex = new StringBuilder();

                        for (byte b : hashBytes) {
                                hex.append(String.format("%02x", b));
                        }

                        return hex.toString();

                } catch (NoSuchAlgorithmException exception) {
                        throw new IllegalStateException(
                                        "SHA-256 algorithm is unavailable",
                                        exception);
                }
        }

        // =========================================================
        // 10. BUILD A CONSISTENT STATUS RESPONSE
        // =========================================================

        private MandateStatusResponse toStatusResponse(
                        Mandate mandate,
                        String message) {

                return toStatusResponse(mandate, message, null);
        }

        private MandateStatusResponse toStatusResponse(
                        Mandate mandate,
                        String message,
                        String demoOtp) {

                MandateStatusResponse response = new MandateStatusResponse(
                                mandate.getLoanApplication().getApplicationId(),
                                mandate.getMandateReference(),
                                mandate.getStatus(),
                                message,
                                demoOtp,
                                mandate.getFailedAttempts());

                // NEW: Send mandate link expiry to the frontend.
                // This is separate from OTP expiry.
                response.setMandateExpiresAt(
                                mandate.getMandateExpiresAt());

                return response;
        }

        // =========================================================
        // 11. GET LATEST MANDATE STATUS
        // =========================================================

        public MandateStatusResponse getLatestMandateStatus(Long applicationId) {

                LoanApplication application = loanApplicationRepository
                                .findById(applicationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Application not found: " + applicationId));

                // FO can only view mandate status for their own application.
                validateApplicationOwnership(application);

                Mandate mandate = mandateRepository
                                .findTopByLoanApplicationOrderByCreatedAtDesc(application)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "No mandate has been initiated for this application"));

                // Status request itself checks whether the link has expired.
                updateMandateExpiry(mandate);

                return toStatusResponse(
                                mandate,
                                "Latest mandate status retrieved successfully");
        }
}
