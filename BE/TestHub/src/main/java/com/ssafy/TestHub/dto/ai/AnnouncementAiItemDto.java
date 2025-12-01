package com.ssafy.TestHub.dto.ai;

import com.ssafy.TestHub.Enum.AiSeverity;
import com.ssafy.TestHub.Enum.JiraIssueStatus;

public record AnnouncementAiItemDto(
        String nickName,
        int index,         // index_in_report
        Long errorId,
        JiraIssueStatus status,
        AiSeverity errorSeverity
) {}
