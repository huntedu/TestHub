package com.ssafy.TestHub.dto.report;

import com.ssafy.TestHub.dto.error.ErrorUploadDto;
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
public class ReportUploadDto {
    private Long announcementId;   // 공고 아이디
    private String userId;            // 유저 아이디
    private String overallReview;     // 총평
    private Integer evaluationScore;  // 평가 점수
    private List<ErrorUploadDto> errors;
}
