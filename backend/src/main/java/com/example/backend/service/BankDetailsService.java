package com.example.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.dto.request.BankDetailsRequest;
import com.example.backend.dto.response.BankDetailsResponse;
import com.example.backend.entity.BankDetails;
import com.example.backend.entity.LoanApplication;
import com.example.backend.enums.ApplicationStage;
import com.example.backend.enums.ApplicationStatus;
import com.example.backend.repository.BankDetailsRepository;
import com.example.backend.repository.LoanApplicationRepository;

@Service
@Transactional
public class BankDetailsService {

        private final LoanApplicationRepository applicationRepository;

        private final BankDetailsRepository bankDetailsRepository;

        public BankDetailsService(
                        LoanApplicationRepository applicationRepository,
                        BankDetailsRepository bankDetailsRepository) {

                this.applicationRepository = applicationRepository;
                this.bankDetailsRepository = bankDetailsRepository;
        }

        public BankDetailsResponse saveBankDetails(
                        Long applicationId,
                        BankDetailsRequest request) {

                LoanApplication application = applicationRepository.findById(applicationId)
                                .orElseThrow(() -> new RuntimeException(
                                                "Application not found"));

                // Normal flow OR Bank Details correction sent back by OPS.
                boolean isBankCorrection = application.getStatus() == ApplicationStatus.SENT_BACK
                                && application.getReturnedStage() == ApplicationStage.REVIEW_AND_CONSENT;

                if (application.getCurrentStage() != ApplicationStage.REVIEW_AND_CONSENT
                                || (application.getStatus() == ApplicationStatus.SENT_BACK
                                                && !isBankCorrection)) {

                        throw new IllegalStateException(
                                        "Bank details cannot be updated at this stage");
                }

                /*
                 * Step 3:
                 * Check whether bank details already exist.
                 *
                 * If they exist, update them.
                 * Otherwise, create a new record.
                 *
                 * This is important because the frontend may allow
                 * the customer/user to edit bank details.
                 */
                BankDetails bankDetails = bankDetailsRepository
                                .findByLoanApplication(application)
                                .orElseGet(() -> {

                                        BankDetails newBankDetails = new BankDetails();

                                        newBankDetails
                                                        .setLoanApplication(application);

                                        return newBankDetails;
                                });

                /*
                 * Step 4:
                 * Copy request data into entity.
                 */
                bankDetails.setAccountHolderName(
                                request.getAccountHolderName());

                bankDetails.setAccountNumber(
                                request.getAccountNumber());

                /*
                 * Store IFSC in uppercase.
                 *
                 * Example:
                 * sbin0001234
                 * becomes
                 * SBIN0001234
                 */
                bankDetails.setIfscCode(
                                request.getIfscCode().toUpperCase());

                bankDetails.setBankName(
                                request.getBankName());

                /*
                 * Step 5:
                 * Save bank details.
                 */
                BankDetails saved = bankDetailsRepository.save(bankDetails);

                // A corrected bank account is not complete until a fresh
                // mandate is successfully verified.
                if (isBankCorrection) {
                        application.setCorrectionCompleted(false);
                        applicationRepository.save(application);
                }

                /*
                 * Step 6:
                 * Return a safe response.
                 *
                 * We do NOT return the complete account number.
                 */
                return mapToResponse(saved);
        }

        /*
         * Convert BankDetails entity into API response.
         */
        private BankDetailsResponse mapToResponse(
                        BankDetails bankDetails) {

                String accountNumber = bankDetails.getAccountNumber();

                String maskedAccountNumber = maskAccountNumber(accountNumber);

                return new BankDetailsResponse(
                                bankDetails.getId(),
                                bankDetails.getLoanApplication()
                                                .getApplicationId(),
                                bankDetails.getAccountHolderName(),
                                maskedAccountNumber,
                                bankDetails.getIfscCode(),
                                bankDetails.getBankName());
        }

        /*
         * Example:
         *
         * 123456789012
         * ↓
         * ********9012
         *
         * Only the last four digits are shown.
         */
        private String maskAccountNumber(
                        String accountNumber) {

                if (accountNumber == null ||
                                accountNumber.length() <= 4) {

                        return "****";
                }

                int visibleDigits = 4;

                String lastFour = accountNumber.substring(
                                accountNumber.length() - visibleDigits);

                return "******" + lastFour;
        }
}