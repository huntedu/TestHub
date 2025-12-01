package com.ssafy.TestHub.dto.error;

import com.ssafy.TestHub.Enum.JiraIssueStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@AllArgsConstructor
@Builder
public class ErrorResponseDto {
    private Long errorId;
    private String imageUrl;
    private String videoUrl;
    private String comment;
    private JiraIssueStatus status;
}
