package com.ssafy.TestHub.repository;

import com.ssafy.TestHub.Enum.AnnouncementStatus;
import com.ssafy.TestHub.Enum.SortBy;
import com.ssafy.TestHub.domain.Project;
import com.ssafy.TestHub.dto.announcement.AnnouncementByProjectResponseDto;
import com.ssafy.TestHub.dto.project.ProjectOverviewResponseDto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {

    @Query("""
    select new com.ssafy.TestHub.dto.announcement.AnnouncementByProjectResponseDto(
        a.title,
        a.announcementId,
        a.createdAt,
        a.testEndDate,
        a.reportCount,
        a.announcementStatus,
        a.testAnnounceState
    )
    from Announcement a
    where a.project.id = :projectId
    """)
    List<AnnouncementByProjectResponseDto> findAnnouncementDtosByProjectId(
            @Param("projectId") Long projectId
    );

    @Query("""
    select new com.ssafy.TestHub.dto.project.ProjectOverviewResponseDto(
        coalesce(count(a), 0),
        coalesce(sum(a.reportCount), 0),
        coalesce(
            (
                sum(a.reportCount) * 100.0
            ) /
            nullif(sum(a.testApplicant), 0),
        0)
    )
    from Announcement a
    where a.project.id = :projectId
    """)
    ProjectOverviewResponseDto aggregateForOverviewUsingReportCount(@Param("projectId") Long projectId);


//    @Query("""
//        select new com.ssafy.TestHub.dto.project.ProjectOverviewResponseDto(
//            coalesce(count(a), 0),
//            coalesce(sum(a.reportCount), 0),
//            coalesce(
//                (
//                    sum(case when a.announcementStatus = com.ssafy.TestHub.Enum.AnnouncementStatus.IN_PROGRESS
//                             then a.reportCount else 0 end) * 100.0
//                ) /
//                nullif(sum(case when a.announcementStatus = com.ssafy.TestHub.Enum.AnnouncementStatus.IN_PROGRESS
//                                then a.testApplicant else 0 end), 0),
//            0)
//        )
//        from Announcement a
//        where a.project.id = :projectId
//    """)
//    ProjectOverviewResponseDto aggregateForOverviewUsingReportCount(@Param("projectId") Long projectId);

    /*
        유저 아이디 기반 프로젝트 조회
     */
    List<Project> findByUser_UserId(String userId);


    /*
        해당 유저에 대한 프로젝트 조회
     */
    Optional<Project> findByUser_UserIdAndId(String userId, Long projectId);
}
