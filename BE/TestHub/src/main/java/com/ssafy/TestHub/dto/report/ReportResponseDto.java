package com.ssafy.TestHub.dto.report;


import com.ssafy.TestHub.dto.error.ErrorResponseDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
@AllArgsConstructor
@Builder
public class ReportResponseDto {
    private String overallReview;     // 총평
    private String aiSummary;         // AI 요약
    private String nickname;
    private Integer evaluationScore;  // 평가 점수
    @Builder.Default
    private List<ErrorResponseDto> errors = new ArrayList<>();
}


