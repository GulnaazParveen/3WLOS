package com.example.backend.dto.request;

import com.example.backend.enums.ApplicationStage;

public class OpsSendBackRequest {

    private ApplicationStage returnedStage;
    private String remarks;

    public ApplicationStage getReturnedStage() {
        return returnedStage;
    }

    public void setReturnedStage(ApplicationStage returnedStage) {
        this.returnedStage = returnedStage;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}