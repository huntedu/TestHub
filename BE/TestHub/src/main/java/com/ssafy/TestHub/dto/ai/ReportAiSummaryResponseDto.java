package com.ssafy.TestHub.dto.ai;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.Map;

@Data
public class ReportAiSummaryResponseDto {
    private Map<String, ResponseAiSummaryItem> byIndex;

    @Data
    @AllArgsConstructor
    public static class ResponseAiSummaryItem {
        private String summary;
        private String severity;
    }
}
