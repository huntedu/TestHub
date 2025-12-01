package com.ssafy.TestHub.repository;

import com.ssafy.TestHub.domain.Report;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {


    @Query("""
        select distinct r
        from Report r
        left join fetch r.errors e
        where r.reportId = :reportId
        order by e.createAt asc, e.errorId asc
        """)
    Optional<Report> findWithErrorsById(@Param("reportId") Long reportId);

    /*
        공고기반 아이디 전체를 가져오기
     */
    @Query("""
        select r.reportId
        from Report r
        where r.announcement.announcementId = :announcementId
        order by r.reportId desc
    """)
    List<Long> findAllReportIdsByAnnouncementId(@Param("announcementId") Long announcementId);

    /*
        다량의 report 추출
     */
    @Query("""
        select distinct r
        from Report r
        left join fetch r.errors e
        left join fetch r.user u
        where r.reportId in :ids
        order by r.reportId desc
    """)
    List<Report> findReportsWithErrorsByIds(List<Long> ids);

}