package com.ssafy.TestHub.repository;

import com.ssafy.TestHub.domain.AnnouncementAISummary;
import com.ssafy.TestHub.domain.AnnouncementAISummaryItem;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AnnouncementAISummaryItemRepository extends JpaRepository<AnnouncementAISummaryItem, Long> {

    // 이번 삭제로 영향받는 부모 summary_id들만 수집
    @Query("""
        select i.summary.summaryId
        from AnnouncementAISummaryItem i
        where i.errorId = :errorId
        group by i.summary.summaryId
    """)
    List<Long> findSummaryIdsByErrorId(@Param("errorId") Long errorId);

    // 자식들 삭제 (bulk)
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from AnnouncementAISummaryItem i where i.errorId = :errorId")
    int deleteByErrorId(@Param("errorId") Long errorId);

    @Query("select distinct i.summary.id from AnnouncementAISummaryItem i where i.errorId in :errorIds")
    List<Long> findSummaryIdsByErrorIds(@Param("errorIds") List<Long> errorIds);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from AnnouncementAISummaryItem i where i.errorId in :errorIds")
    int deleteByErrorIdIn(@Param("errorIds") List<Long> errorIds);
    
    /*
        서머리 ID기반 서머리 Item 삭제
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        delete from AnnouncementAISummaryItem i
         where i.summary.summaryId in :summaryIds
    """)
    void deleteBySummaryIdIn(@Param("summaryIds") List<Long> summaryIds);
}
