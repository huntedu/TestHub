package com.ssafy.TestHub.dto.announcement;

import com.ssafy.TestHub.Enum.AnnouncementStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@Builder
public class AnnouncementsResponseDto {
    private String title;
    private Long announcement_id;
    private AnnouncementStatus announcementStatus;
    // 모집일 - 모집 마감일 사용
    private LocalDateTime createdAt;
    private LocalDateTime recruitEndDate;
    private String description;
    private String representativeImageUrl;
    private int testPayment;
    private int testParticipants;
    private int testMaxApplicant;
}
