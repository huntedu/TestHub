package com.ssafy.TestHub.dto.user;

import com.mysql.cj.log.Log;
import com.ssafy.TestHub.Enum.UserAnnouncementTestState;
import jakarta.persistence.Column;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@Builder
public class UserAnnouncementResponseDto {
    private String title;
    private Long announcementId;
    private LocalDateTime createdAt;              // 등록일
    private LocalDateTime testEndDate;            // 테스트 마감일
    private UserAnnouncementTestState userAnnouncementState;
    private String testLink;                // 테스트 링크
    private String testSecretKey;           // 테스트 시크릿 키
}

