package com.example.backend.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.dto.request.OpsSendBackRequest;
import com.example.backend.dto.response.DocumentResponse;
import com.example.backend.dto.response.OpsApplicationDetailResponse;
import com.example.backend.dto.response.OpsApplicationListResponse;
import com.example.backend.entity.AppUser;
import com.example.backend.entity.BankDetails;
import com.example.backend.entity.DrivingLicense;
import com.example.backend.entity.LoanApplication;
import com.example.backend.entity.Mandate;
import com.example.backend.entity.Document;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.BankDetailsRepository;
import com.example.backend.repository.DocumentRepository;
import com.example.backend.repository.DrivingLicenseRepository;
import com.example.backend.repository.LoanApplicationRepository;
import com.example.backend.repository.MandateRepository;
import com.example.backend.enums.ApplicationStage;
import com.example.backend.enums.ApplicationStatus;
import com.example.backend.enums.DocumentStatus;
import com.example.backend.enums.DocumentType;
import com.example.backend.enums.MandateStatus;

@Service
public class OpsApplicationService {

    private final LoanApplicationRepository applicationRepository;
    private final AppUserRepository userRepository;
    private final DrivingLicenseRepository drivingLicenseRepository;
    private final BankDetailsRepository bankDetailsRepository;
    private final MandateRepository mandateRepository;
    private final DocumentRepository documentRepository;

    public OpsApplicationService(
            LoanApplicationRepository applicationRepository,
            AppUserRepository userRepository,
            DrivingLicenseRepository drivingLicenseRepository,
            BankDetailsRepository bankDetailsRepository,
            MandateRepository mandateRepository,
            DocumentRepository documentRepository) {

        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.drivingLicenseRepository = drivingLicenseRepository;
        this.bankDetailsRepository = bankDetailsRepository;
        this.mandateRepository = mandateRepository;
        this.documentRepository = documentRepository;
    }

    // 1. Get all applications for the OPS dashboard
    @Transactional(readOnly = true)
    public List<OpsApplicationListResponse> getAllApplications() {

        return applicationRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(application -> new OpsApplicationListResponse(
                        application.getApplicationId(),
                        application.getCustomer() != null
                                ? application.getCustomer().getName()
                                : null,
                        application.getCustomer() != null
                                ? application.getCustomer().getMobile()
                                : null,
                        application.getStatus(),
                        application.getCreatedAt()))
                .collect(Collectors.toList());
    }

    // 2. Get one application's complete review details
    @Transactional(readOnly = true)
    public OpsApplicationDetailResponse getApplicationDetails(Long applicationId) {

        LoanApplication application = getApplication(applicationId);

        OpsApplicationDetailResponse response = new OpsApplicationDetailResponse();

        response.setApplicationId(application.getApplicationId());
        response.setStatus(application.getStatus());
        response.setCurrentStage(application.getCurrentStage());
        response.setReturnedStage(application.getReturnedStage());
        response.setOpsRemarks(application.getOpsRemarks());
        response.setCreatedAt(application.getCreatedAt());

        // Customer details
        if (application.getCustomer() != null) {
            response.setCustomerName(application.getCustomer().getName());
            response.setCustomerAge(application.getCustomer().getAge());
            response.setMobile(application.getCustomer().getMobile());
            response.setPan(application.getCustomer().getPan());
            response.setAddress(application.getCustomer().getAddress());
        }

        // Vehicle details
        if (application.getVehicle() != null) {
            response.setVehicleType(
                    application.getVehicle().getVehicleType() != null
                            ? application.getVehicle().getVehicleType().name()
                            : null);
            response.setVehiclePrice(application.getVehicle().getVehiclePrice());
        }

        // Loan details
        if (application.getLoan() != null) {
            response.setLoanAmount(application.getLoan().getLoanAmount());
            response.setDownPayment(application.getLoan().getDownPayment());
            response.setTenureMonths(application.getLoan().getTenureMonths());
            response.setInterestRate(application.getLoan().getInterestRate());
            response.setMonthlyEmi(application.getLoan().getMonthlyEmi());
        }

        // Driving licence details
        drivingLicenseRepository.findByLoanApplication(application)
                .ifPresent(license -> {
                    response.setLicenseNumber(license.getLicenseNumber());
                    response.setIssueDate(license.getIssueDate());
                    response.setExpiryDate(license.getExpiryDate());
                    response.setDateOfBirth(license.getDateOfBirth());
                });

        // Bank details — never return the complete account number
        bankDetailsRepository.findByLoanApplication(application)
                .ifPresent(bank -> {
                    response.setAccountHolderName(bank.getAccountHolderName());
                    response.setMaskedAccountNumber(maskAccountNumber(bank.getAccountNumber()));
                    response.setIfscCode(bank.getIfscCode());
                    response.setBankName(bank.getBankName());
                });

        // Latest mandate details
        mandateRepository.findTopByLoanApplicationOrderByCreatedAtDesc(application)
                .ifPresent(mandate -> {
                    response.setMandateStatus(
                            mandate.getStatus() != null ? mandate.getStatus().name() : null);
                    response.setMandateReference(mandate.getMandateReference());
                    response.setMandateVerifiedAt(mandate.getOtpVerifiedAt());
                });

        return response;
    }

    // 3. Send an application back to FO for correction
    @Transactional
    public void sendBackApplication(Long applicationId, OpsSendBackRequest request) {

        LoanApplication application = getApplication(applicationId);

        if (application.getStatus() != ApplicationStatus.SUBMITTED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only submitted applications can be sent back.");
        }

        if (request == null || request.getReturnedStage() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Please select the stage to be corrected.");
        }

        if (request.getRemarks() == null || request.getRemarks().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Correction remarks are required.");
        }

        validateReturnStage(request.getReturnedStage());

        AppUser opsUser = getLoggedInOpsUser();

        application.setStatus(ApplicationStatus.SENT_BACK);
        application.setReturnedStage(request.getReturnedStage());
        application.setCurrentStage(request.getReturnedStage());
        application.setCorrectionCompleted(false);
        application.setOpsRemarks(request.getRemarks().trim());
        application.setReviewedBy(opsUser);
        application.setReviewedAt(LocalDateTime.now());
        application.setUpdatedAt(LocalDateTime.now());

        applicationRepository.save(application);
    }

    // 4. Approve an application after checking required conditions
    @Transactional
    public void approveApplication(Long applicationId) {

        LoanApplication application = getApplication(applicationId);

        if (application.getStatus() != ApplicationStatus.SUBMITTED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only submitted applications can be approved.");
        }

        // OPS approval is allowed only after FO completes KFS and Agreement
        if (application.getCurrentStage() != ApplicationStage.KFS_AND_AGREEMENT) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Application has not completed the KFS and Agreement stage.");
        }

        // Check that the latest mandate is completed
        Mandate mandate = mandateRepository
                .findTopByLoanApplicationOrderByCreatedAtDesc(application)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Mandate record not found."));

        if (mandate.getStatus() != MandateStatus.COMPLETED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Mandate is not completed.");
        }

        // Check that both KFS and Agreement PDFs are generated
        checkGeneratedDocument(application, DocumentType.KFS);
        checkGeneratedDocument(application, DocumentType.AGREEMENT);

        AppUser opsUser = getLoggedInOpsUser();

        application.setStatus(ApplicationStatus.APPROVED);
        application.setReturnedStage(null);
        application.setOpsRemarks(null);
        application.setReviewedBy(opsUser);
        application.setReviewedAt(LocalDateTime.now());
        application.setUpdatedAt(LocalDateTime.now());

        applicationRepository.save(application);
    }

    // 5. Mark an approved application as disbursed
    @Transactional
    public void markAsDisbursed(Long applicationId) {

        LoanApplication application = getApplication(applicationId);

        if (application.getStatus() != ApplicationStatus.APPROVED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only approved applications can be marked as disbursed.");
        }

        AppUser opsUser = getLoggedInOpsUser();

        application.setStatus(ApplicationStatus.DISBURSED);
        application.setCurrentStage(ApplicationStage.DISBURSEMENT);
        application.setReviewedBy(opsUser);
        application.setReviewedAt(LocalDateTime.now());
        application.setUpdatedAt(LocalDateTime.now());

        applicationRepository.save(application);
    }

    private LoanApplication getApplication(Long applicationId) {
        return applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Loan application not found."));
    }

    private AppUser getLoggedInOpsUser() {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Please log in again.");
        }

        String loginId = authentication.getName();

        AppUser user = userRepository.findByLoginId(loginId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Logged-in user not found."));

        if (user.getRole() == null || !"OPS".equals(user.getRole().name())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Only OPS users can perform this action.");
        }

        if (!"Y".equalsIgnoreCase(user.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "This user account is inactive.");
        }

        return user;
    }

    private void validateReturnStage(ApplicationStage stage) {

        boolean allowed = stage == ApplicationStage.CUSTOMER_AND_LOAN_DETAILS
                || stage == ApplicationStage.KYC_AND_ELIGIBILITY
                || stage == ApplicationStage.REVIEW_AND_CONSENT
                || stage == ApplicationStage.KFS_AND_AGREEMENT;

        if (!allowed) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid correction stage selected.");
        }
    }

    private void checkGeneratedDocument(
            LoanApplication application, DocumentType documentType) {

        Document document = documentRepository
                .findByLoanApplicationAndDocumentType(application, documentType)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        documentType + " document not found."));

        if (document.getStatus() != DocumentStatus.GENERATED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    documentType + " document has not been generated.");
        }
    }

    private String maskAccountNumber(String accountNumber) {

        if (accountNumber == null || accountNumber.isBlank()) {
            return null;
        }

        if (accountNumber.length() <= 4) {
            return "XXXX";
        }

        return "XXXXXX" + accountNumber.substring(accountNumber.length() - 4);
    }
}