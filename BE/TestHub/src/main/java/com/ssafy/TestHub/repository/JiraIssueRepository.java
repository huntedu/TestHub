package com.ssafy.TestHub.repository;

import com.ssafy.TestHub.domain.JiraInfo;
import com.ssafy.TestHub.domain.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface JiraIssueRepository extends JpaRepository<JiraInfo, Long> {
    Optional<JiraInfo> findByProject(Project project);

    Optional<JiraInfo> findByProject_Id(Long projectId);
}
