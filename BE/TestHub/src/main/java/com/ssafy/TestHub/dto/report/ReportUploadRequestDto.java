package com.ssafy.TestHub.dto.report;

import com.ssafy.TestHub.dto.error.ErrorUploadRequestDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportUploadRequestDto {
    private String secretKey;   // 시크릿키
    private String overallReview;     // 총평
    private Integer evaluationScore;  // 평가 점수
    private List<ErrorUploadRequestDto> errors;
}
