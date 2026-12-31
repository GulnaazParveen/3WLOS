
package com.example.backend.dto.response;

import com.example.backend.enums.ApplicationStage;
import com.example.backend.enums.ApplicationStatus;

public class MyApplicationResponse {

    private Long applicationId;
    private String customerName;
    private ApplicationStage currentStage;
    private ApplicationStatus status;

       // OPS correction details
    private ApplicationStage returnedStage;
    private String opsRemarks;

    public MyApplicationResponse(
            Long applicationId,
            String customerName,
            ApplicationStage currentStage,
            ApplicationStatus status,ApplicationStage returnedStage,
            String opsRemarks) {

        this.applicationId = applicationId;
        this.customerName = customerName;
        this.currentStage = currentStage;
        this.status = status;
        this.returnedStage = returnedStage;
        this.opsRemarks = opsRemarks;
    }

    public Long getApplicationId() {
        return applicationId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public ApplicationStage getCurrentStage() {
        return currentStage;
    }

    public ApplicationStatus getStatus() {
        return status;
    }

     public ApplicationStage getReturnedStage() {
        return returnedStage;
    }

    public String getOpsRemarks() {
        return opsRemarks;
    }
}
