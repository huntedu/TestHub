package com.ssafy.TestHub.repository;

import com.ssafy.TestHub.domain.Error;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ErrorRepository extends JpaRepository<Error, Long> {


    // 1) reportId 기준으로 정렬 + Pageable 적용 (ID만)
    @Query("""
      select e.errorId
      from Error e
      where e.report.reportId = :reportId
      order by e.createAt asc, e.errorId asc
    """)
    Page<Long> findPageIds(Long reportId, Pageable pageable);


    // 2) 그 ID로 fetch join (media 포함)
    @Query("""
      select distinct e
      from Error e
      left join fetch e.media
      where e.errorId = :errorId
    """)
    Optional<Error> findWithMediaById(@Param("errorId") Long errorId);

    /*
        error 기반으로 fetch를 해서 media도 모두 꺼내온다.
     */
    @Query("""
    select distinct e
    from Error e
    left join fetch e.media m
    where e in :errors
    """)
    List<Error> findAllWithMediaByErrors(@Param("errors") List<Error> errors);

    /*
        reportId들 기반으로 해서 error 값 가져오기 
     */
    @Query("""
      select distinct e
      from Error e
      left join fetch e.media m
      where e.errorId in :ids
    """)
    List<Error> fetchMediaByErrorIds(@Param("ids") List<Long> ids);

    Optional<Error> findByJiraIssueKey(String jiraIssueKey);
}
