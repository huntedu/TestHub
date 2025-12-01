package com.ssafy.TestHub.dto.announcement;

import com.ssafy.TestHub.Enum.AnnouncementStatus;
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
public class AnnouncementResponseDto {
    private String title;                         // 제목
    private AnnouncementStatus announcementStatus; // 공고 상태
    private String representativeURL;             // 대표 이미지
    private String description;                   // 소개
    private List<String> testGoals;               // 테스트 목표
    private List<String> testNotices;             // 테스트 유의사항
    private LocalDateTime createdAt;              // 등록일
    private LocalDateTime testEndDate;            // 테스트 마감일
    private LocalDateTime recruitEndDate;         // 모집 마감일
    private String testLink;                      // 테스트 링크
    private Integer testMaxApplicant;             // 테스트 최대인원
    private Integer testParticipants;                // 테스트 신청인원
    private Integer testPayment;                  // 테스트 지불 비용
    private String representativeOriginName;
}
