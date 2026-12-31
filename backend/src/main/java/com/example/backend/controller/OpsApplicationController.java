package com.example.backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.backend.dto.request.OpsSendBackRequest;
import com.example.backend.dto.response.OpsApplicationDetailResponse;
import com.example.backend.dto.response.OpsApplicationListResponse;
import com.example.backend.service.OpsApplicationService;

@RestController
@RequestMapping("/api/v1/ops/applications")
public class OpsApplicationController {

    private final OpsApplicationService opsApplicationService;

    public OpsApplicationController(OpsApplicationService opsApplicationService) {
        this.opsApplicationService = opsApplicationService;
    }

    // GET: All applications for the OPS dashboard
    @GetMapping
    public ResponseEntity<List<OpsApplicationListResponse>> getAllApplications() {

        return ResponseEntity.ok(
                opsApplicationService.getAllApplications());
    }

    // GET: Full details of one application
    @GetMapping("/{applicationId}")
    public ResponseEntity<OpsApplicationDetailResponse> getApplicationDetails(
            @PathVariable Long applicationId) {

        return ResponseEntity.ok(
                opsApplicationService.getApplicationDetails(applicationId));
    }

    // POST: Send application back to FO for correction
    @PostMapping("/{applicationId}/send-back")
    public ResponseEntity<String> sendBackApplication(
            @PathVariable Long applicationId,
            @RequestBody OpsSendBackRequest request) {

        opsApplicationService.sendBackApplication(applicationId, request);

        return ResponseEntity.ok("Application sent back to FO for correction.");
    }

    // POST: Approve application
    @PostMapping("/{applicationId}/approve")
    public ResponseEntity<String> approveApplication(
            @PathVariable Long applicationId) {

        opsApplicationService.approveApplication(applicationId);

        return ResponseEntity.ok("Loan application approved successfully.");
    }

    // POST: Mark approved application as disbursed
    @PostMapping("/{applicationId}/disburse")
    public ResponseEntity<String> markAsDisbursed(
            @PathVariable Long applicationId) {

        opsApplicationService.markAsDisbursed(applicationId);

        return ResponseEntity.ok("Loan application marked as disbursed.");
    }
}