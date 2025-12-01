package com.ssafy.TestHub.dto.report;

import java.util.List;

public record ReportSeveritySummary(
        List<SeverityItem> critical,
        List<SeverityItem> high,
        List<SeverityItem> medium,
        List<SeverityItem> low,
        List<SeverityItem> lowest
) {
    public record SeverityItem(Long errorId, String summary) {}
}

