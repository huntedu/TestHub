package com.ssafy.TestHub.dto.ai;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.Map;

@Data
public class ReportAiSummaryParsingDto {
    private Map<String, AiSummaryItem> byIndex;

    @Data
    @AllArgsConstructor
    public static class AiSummaryItem {
        private String summary;
        private Long errorId;
        private String severity;
    }
}
