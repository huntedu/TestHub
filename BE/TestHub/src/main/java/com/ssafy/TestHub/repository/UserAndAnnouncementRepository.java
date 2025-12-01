package com.ssafy.TestHub.repository;

import com.ssafy.TestHub.Enum.SortBy;
import com.ssafy.TestHub.domain.Announcement;
import com.ssafy.TestHub.domain.User;
import com.ssafy.TestHub.domain.UserAndAnnouncement;
import com.ssafy.TestHub.dto.announcement.ApplicantsResponseDto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserAndAnnouncementRepository extends JpaRepository<UserAndAnnouncement, Long> {
    boolean existsByUser_UserIdAndAnnouncement_AnnouncementId(String userId, Long announcementId);

    @Query("""
    SELECT new com.ssafy.TestHub.dto.announcement.ApplicantsResponseDto(
        u.nickname,
        r.reportId,
        ua.testCompleteDate,
        COALESCE(r.errorCount, 0),
        CASE 
            WHEN ua.testCompleteDate IS NOT NULL THEN com.ssafy.TestHub.Enum.ProgressStage.COMPLETED
            ELSE com.ssafy.TestHub.Enum.ProgressStage.BEFORE_START
        END
    )
    FROM UserAndAnnouncement ua
    JOIN ua.user u
    LEFT JOIN Report r
      ON r.user = u AND r.announcement = ua.announcement
    WHERE ua.announcement.announcementId = :announcementId
    """)
    List<ApplicantsResponseDto> findApplicantsSummaryByAnnouncementId(
            @Param("announcementId") Long announcementId
    );

    /*
        UserId , announcementId 기반 테이블 찾기
     */
    Optional<UserAndAnnouncement> findByUser_UserIdAndAnnouncement_AnnouncementId(String userId, Long announcementId);


    @Query("""
        SELECT ua FROM UserAndAnnouncement ua
        JOIN FETCH ua.announcement a
        WHERE ua.user.userId = :userId
        """)
    List<UserAndAnnouncement> findAllByUserIdWithAnnouncement(@Param("userId") String userId);


    @Query("""
        SELECT CASE WHEN COUNT(ua) > 0 THEN true ELSE false END
        FROM UserAndAnnouncement ua
        JOIN ua.user u
        JOIN ua.announcement a
        WHERE u.userId = :userId
        AND ua.testCompleteDate IS NULL
        AND a.testLink = :url
    """)
    boolean existsByUser_UserIdAndAnnouncement_TestLinkAndTestParticipationDateIsNull(@Param("userId") String userId, @Param("url") String url);
}
