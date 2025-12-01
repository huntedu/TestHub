package com.ssafy.TestHub.repository;

import com.ssafy.TestHub.domain.AnnouncementAISummary;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface AnnouncementAISummaryRepository extends JpaRepository<AnnouncementAISummary, Long> {

    /** ✅ 특정 공고의 기존 요약 전부 삭제 (자식도 orphanRemoval로 함께 삭제됨) */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from AnnouncementAISummary s where s.announcement.announcementId = :announcementId")
    void deleteByAnnouncementId(@Param("announcementId") Long announcementId);

    /** ✅ 공고별 요약 전체 조회 (orderIndex 순서 보장) */
    @EntityGraph(attributePaths = "items")
    List<AnnouncementAISummary> findAllByAnnouncement_AnnouncementIdOrderByOrderIndexAsc(Long announcementId);

    /*
        고아 부모 삭제용 (에러 삭제 시)
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        delete from AnnouncementAISummary s
        where s.summaryId in :ids
          and not exists (
              select 1 from AnnouncementAISummaryItem i
              where i.summary.summaryId = s.summaryId
          )
    """)
    int deleteEmptyByIds(@Param("ids") List<Long> ids);
}
