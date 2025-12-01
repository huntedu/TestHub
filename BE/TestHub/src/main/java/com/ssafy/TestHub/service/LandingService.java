package com.ssafy.TestHub.service;

import com.ssafy.TestHub.domain.Announcement;
import com.ssafy.TestHub.dto.landing.LandingOverviewResponseDto;
import com.ssafy.TestHub.repository.AnnouncementRepositoy;
import com.ssafy.TestHub.repository.ReportRepository;
import com.ssafy.TestHub.repository.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class LandingService {

    private final AnnouncementRepositoy announcementRepositoy;
    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    
    /*
        총 공고 수
        총 리포스 수
        총 테스트 수 조회
     */
    public LandingOverviewResponseDto getLandingOverview() {
        int announcementCount = announcementRepositoy.findAll().size();

        int reportCount =reportRepository.findAll().size();

        int testUserCount = userRepository.countByUserTesterType();

        return LandingOverviewResponseDto.builder()
                .announcementCount(announcementCount)
                .reportCount(reportCount)
                .testUserCount(testUserCount)
                .build();

    }
}
