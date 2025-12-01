package com.ssafy.TestHub.scheduler;

import com.ssafy.TestHub.domain.Announcement;
import com.ssafy.TestHub.repository.AnnouncementRepositoy;
import com.ssafy.TestHub.service.AiService;
import com.ssafy.TestHub.service.AnnouncementService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor

@Slf4j
public class AnnouncementScheduler {

    private final AnnouncementService announcementService;
    private final AiService aiService;

    // 매시 정각 실행 예시 (Asia/Seoul 기준 시스템 TZ 가정)
    @Scheduled(cron = "0 0 * * * *")
    public void syncStatusesHourly() {
        log.info("스케쥴러 동작");
        // 1) 상태 갱신 (별도 트랜잭션)
        announcementService.updateRecruitCompleted();
        announcementService.updateTestCompleted();
        // 2) 요약 생성 (별도 트랜잭션 + 예외 격리)
        announcementService.summarizeCompletedWithoutSummary();
    }


}
