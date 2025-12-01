package com.ssafy.TestHub.dto.announcement;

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
public class AnnouncementUploadRequestDto {
    private String title;                         // 제목
    private Long projectId;
    private String description;                   // 소개
    private List<String> testGoals;               // 테스트 목표
    private List<String> testNotices;             // 테스트 유의사항
    private LocalDateTime testEndDate;            // 테스트 마감일
    private LocalDateTime recruitEndDate;         // 모집 마감일
    private Integer testMaxApplicant;             // 테스트 최대인원
    private Integer testPayment;                  // 테스트 지불 비용
    private String testLink;                      // 테스트 링크

}
