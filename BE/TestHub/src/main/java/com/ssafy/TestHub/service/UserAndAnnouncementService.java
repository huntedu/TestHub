package com.ssafy.TestHub.service;

import com.ssafy.TestHub.Enum.ErrorCode;
import com.ssafy.TestHub.domain.Announcement;
import com.ssafy.TestHub.domain.UserAndAnnouncement;
import com.ssafy.TestHub.dto.announcement.AnnouncementByTestSecretKeyDto;
import com.ssafy.TestHub.dto.announcement.AnnouncementByTestSecretKeyResponseDto;
import com.ssafy.TestHub.repository.AnnouncementRepositoy;
import com.ssafy.TestHub.repository.UserAndAnnouncementRepository;
import com.ssafy.TestHub.util.CustomApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.extern.slf4j.Slf4j;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class UserAndAnnouncementService {
    private final UserAndAnnouncementRepository userAndAnnouncementRepo;
    private final AnnouncementRepositoy announcementRepo;

    @Transactional(readOnly = true)
    public boolean checkUserAuthorityInUri(String userId, long announcementId) {
        return userAndAnnouncementRepo.existsByUser_UserIdAndAnnouncement_AnnouncementId(userId, announcementId);
    }

//    public UserAndAnnouncement apply(String userId, long announcementId, LocalDateTime testCompleteDate) {
//
//        UserAndAnnouncement userAndAnnouncement = UserAndAnnouncement.builder()
//                .userId(userId)
//                .announcementId(announcementId)
//                .testCompleteDate(testCompleteDate)
//                .build();
//
//        try {
//            return (userAndAnnouncementRepo.save(userAndAnnouncement));
//        } catch (DataIntegrityViolationException e) {
//            throw new IllegalStateException("중복 참여자입니다.", e);
//        }
//    }

    public String checkUserParticipation(String userId, String secretKey, String url) {
        Announcement announcement = announcementRepo.findByTestSecretKey(secretKey)
                .orElseThrow(() -> new CustomApiException(ErrorCode.INSUFFICIENT_PERMISSIONS));

        if (!announcement.getTestLink().contains(url))
            throw new CustomApiException(ErrorCode.INVALID_TEST_URL);

        UserAndAnnouncement userAndAnnouncement = userAndAnnouncementRepo.findByUser_UserIdAndAnnouncement_AnnouncementId(userId, announcement.getAnnouncementId())
                .orElseThrow(() -> new CustomApiException(ErrorCode.NOT_A_PARTICIPANT));

        if (userAndAnnouncement.getTestCompleteDate() != null)
            throw new CustomApiException(ErrorCode.TEST_ALREADY_COMPLETED);

        LocalDateTime now = LocalDateTime.now();

        if (announcement.getTestEndDate().isBefore(now)) {
            throw new CustomApiException(ErrorCode.TEST_PERIOD_EXPIRED);
        }

        return announcement.getTitle();
    }
}
