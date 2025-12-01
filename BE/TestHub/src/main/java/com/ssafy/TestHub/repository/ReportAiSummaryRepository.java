package com.ssafy.TestHub.repository;

import com.ssafy.TestHub.domain.ReportAiSummary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface ReportAiSummaryRepository extends JpaRepository<ReportAiSummary, Long> {

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from ReportAiSummary r where r.report.id = :reportId")
    void deleteByReportId(@Param("reportId") Long reportId);

    List<ReportAiSummary> findByReport_ReportIdOrderByOrderIndexAsc(Long reportId);

    @Modifying
    @Query("delete from ReportAiSummary i where i.errorId = :errorId")
    void deleteByErrorId(@Param("errorId") Long errorId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from ReportAiSummary r where r.errorId in :errorIds")
    int deleteByErrorIdIn(@Param("errorIds") List<Long> errorIds);

    @Query("""
        select r.errorId, r.severity
        from ReportAiSummary r
        where r.errorId in :errorIds
    """)
    List<Object[]> findSeverityByErrorIds(@Param("errorIds") List<Long> errorIds);
}
