package com.ssafy.TestHub.repository;

import com.ssafy.TestHub.Enum.AnnouncementStatus;
import com.ssafy.TestHub.domain.Announcement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;


@Repository
public interface AnnouncementRepositoy extends JpaRepository<Announcement, Long> {
    Page<Announcement> findAll(Pageable pageable);


    Page<Announcement> findByAnnouncementStatus(AnnouncementStatus announcementStatus, Pageable pageable);


    @Query("""
        select a
          from Announcement a
         where a.announcementStatus <> com.ssafy.TestHub.Enum.AnnouncementStatus.COMPLETED
           and a.recruitEndDate <= :now
    """)
    List<Announcement> findNeedRecruitComplete(LocalDateTime now);

    /*
        공고별 테스트 진행 상태 변경
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        update Announcement a
           set a.testAnnounceState = com.ssafy.TestHub.Enum.TestAnnounceState.COMPLETED
         where a.testAnnounceState <> com.ssafy.TestHub.Enum.TestAnnounceState.COMPLETED
           and a.testEndDate <= :now
    """)
    void updateTestStateToCompleted(@Param("now") LocalDateTime now);

    @Query("""
        select a
          from Announcement a
         where a.testAnnounceState = com.ssafy.TestHub.Enum.TestAnnounceState.COMPLETED
           and a.reportAiSummaryCompleteDate is null
    """)
    List<Announcement> findCompletedWithoutReportSummary();

    Optional<Announcement> findByTestSecretKey(String testSecretKey);

}