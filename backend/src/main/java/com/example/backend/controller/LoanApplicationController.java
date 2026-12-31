package com.example.backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.dto.request.CreateApplicationRequest;
import com.example.backend.dto.response.CreateApplicationResponse;
import com.example.backend.service.LoanApplicationService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import com.example.backend.dto.response.MyApplicationResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/applications")
public class LoanApplicationController {

        private final LoanApplicationService service;

        public LoanApplicationController(
                        LoanApplicationService service) {

                this.service = service;
        }

        // Module 1: Create application
        @PostMapping
        public ResponseEntity<CreateApplicationResponse> createApplication(
                        @Valid @RequestBody CreateApplicationRequest request) {

                CreateApplicationResponse response = service.createApplication(request);

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(response);
        }

        // Module 1 completed → move to Module 2
        @PostMapping("/{applicationId}/submit")
        public ResponseEntity<String> submitApplication(
                        @PathVariable Long applicationId) {

                service.submitApplication(applicationId);

                return ResponseEntity.ok(
                                "Application submitted successfully. "
                                                + "Moved to KYC and Eligibility.");
        }

        // FO resubmits the application after correcting the requested details
        @PostMapping("/{applicationId}/resubmit")
        public ResponseEntity<String> resubmitApplication(
                        @PathVariable Long applicationId) {

                service.resubmitApplication(applicationId);

                return ResponseEntity.ok(
                                "Application corrected and resubmitted successfully.");
        }

        // NEW: Get all applications created by the logged-in FO
        @GetMapping("/my-applications")
        public ResponseEntity<List<MyApplicationResponse>> getMyApplications() {

                List<MyApplicationResponse> applications = service.getMyApplications();

                return ResponseEntity.ok(applications);
        }

        // Update Customer & Loan details after OPS sends back the application
        @PostMapping("/{applicationId}/correct-customer-loan")
        public ResponseEntity<String> correctCustomerAndLoanDetails(
                        @PathVariable Long applicationId,
                        @Valid @RequestBody CreateApplicationRequest request) {

                service.updateCustomerAndLoanDetails(applicationId, request);

                return ResponseEntity.ok(
                                "Customer and Loan details updated successfully.");
        }

        // Get one existing application for FO editing
@GetMapping("/{applicationId}")
public ResponseEntity<CreateApplicationResponse> getApplicationForEdit(
        @PathVariable Long applicationId) {

    CreateApplicationResponse response =
            service.getApplicationForEdit(applicationId);

    return ResponseEntity.ok(response);
}

}