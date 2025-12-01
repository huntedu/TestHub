package com.ssafy.TestHub.dto.announcement;

import com.ssafy.TestHub.Enum.AnnouncementStatus;
import com.ssafy.TestHub.Enum.TestAnnounceState;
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
public class AnnouncementByProjectResponseDto {
    private String title;                         // 제목
    private Long announcementId;                  // 공고 ID
    private LocalDateTime testStartDate;          // 테스트 시작 일자
    private LocalDateTime testEndDate;            // 테스트 마감일
    private int reportCount;                      // 리포트 수
    private AnnouncementStatus announcementStatus; // 공고 상태
    private TestAnnounceState testAnnounceState;
}
