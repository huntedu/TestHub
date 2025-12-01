package com.ssafy.TestHub.dto.announcement;

import com.ssafy.TestHub.Enum.ProgressStage;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApplicantsResponseDto {
    private String nickName;                      // 유저 닉네임
    private Long reportId;                        // 리포트 ID
    private LocalDateTime testCompleteDate;       // 테스트 완료일자
    private int errorCount;                       // 에러 카운트
    private ProgressStage progressStep;           // 진행 상테
}
