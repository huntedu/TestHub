// src/api/project/types.ts
// 프로젝트 API DTO 타입
export type ProjectCreateDto = { title: string };
export type ProjectCreateResponse = { projectId: number; title: string };

export type ProjectPatchDto  = { title: string };

export type ProjectDto = {
  id: number;
  title: string;
};

// 프로젝트 개요 응답 DTO
export type ProjectOverviewDto = {
  totalAnnounceCount: number;   // ← 필드명 수정
  totalUserReportCount: number;
  testCompletePercent: number;  // 0~100 정수/실수
};

// Jira 정보 응답 DTO
export type JiraInfoResponse = {
  projectId: number;
  jiraDomain: string | null;
  projectKey: string | null;
  configured: boolean;
};

// Jira 최초 설정 요청
export type JiraInitRequest = {
  projectId: number;
  jiraDomain: string;
  projectKey: string;
};

export type JiraInitResponse = void;

// Jira 수정 요청
export type JiraInfoUpdateRequest = {
  jiraDomain: string;
  projectKey: string;
};

// Jira 이슈 생성 요청/응답
export type CreateJiraIssueReq = {
  projectId: number;
  summary: string;
  description: string;
  issueTypeName: "Story" | "Bug" | "Task";
  assigneeAccountId?: string | null;
  priorityName?: string | null;
};

export type CreateJiraIssueRes = {
  id: string;
  key: string;
  self: string;
};