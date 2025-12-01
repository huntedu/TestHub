package com.ssafy.TestHub.dto.jira;

import jakarta.validation.constraints.NotNull;
import lombok.Builder;

public class JiraDtos {

    // 이슈 생성 요청 (프론트에서 전달) — 기존 그대로 사용
    public record CreateIssueRequest(
            @NotNull Long projectId,
            String summary,
            String description,
            String issueTypeName,     // Task / Bug / Story
            String assigneeAccountId,
            String priorityName
    ) {}

    // 이슈 생성 응답 — 기존 그대로 사용
    public record CreateIssueResponse(
            String id, String key, String self
    ) {}

    // 프로젝트에 Jira 연동 정보 최초 저장: 도메인 + 프로젝트키만
    public record JiraInitRequest(
            @NotNull Long projectId,
            String jiraDomain,        // https://xxx.atlassian.net
            String projectKey         // 예: ABC
    ) {}

    // Jira 연동 정보 조회 응답: 도메인 + 프로젝트키만
    @Builder
    public record JiraInfoResponse(
            Long projectId,
            String jiraDomain,
            String projectKey,
            boolean configured
    ) {}

    // Jira 연동 정보 수정: 도메인 + 프로젝트키만 (apikey/email 제거)
    public record JiraInfoUpdateRequest(
            String jiraDomain,
            String projectKey
    ) {}
}
