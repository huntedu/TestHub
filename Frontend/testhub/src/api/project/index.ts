// src/api/project/index.ts
// 프로젝트 관련 API 요청 모듈 (axios)
import { api } from '@/api/client';
import type {
  ProjectCreateDto,
  ProjectCreateResponse,
  ProjectPatchDto,
  ProjectDto,
  ProjectOverviewDto,
  JiraInfoResponse,
  JiraInitRequest,
  JiraInitResponse,
  CreateJiraIssueReq,
  CreateJiraIssueRes,
  JiraInfoUpdateRequest
} from './types';

export async function postProject(body: ProjectCreateDto): Promise<ProjectCreateResponse> {
  const { data } = await api.post('/auth/project', body);
  return data as ProjectCreateResponse;
}

export async function patchProject(projectId: number, body: ProjectPatchDto): Promise<void> {
  await api.patch(`/auth/project/${projectId}`, body);
}

export async function deleteProject(projectId: number): Promise<void> {
  await api.delete(`/auth/project/${projectId}`);
}

// 목록 조회 (로그인 유저 기준)
export async function getProjectsByUser(): Promise<ProjectDto[]> {
  const { data } = await api.get<ProjectDto[]>('/auth/project/user');
  return data;
}

// 프로젝트 개요 조회
export async function getProjectOverview(projectId: number): Promise<ProjectOverviewDto> {
  const { data } = await api.get<ProjectOverviewDto>(`/auth/project/${projectId}/overview`);
  return data;
}

// Jira 정보 조회
export async function getJiraInfo(projectId: number): Promise<JiraInfoResponse> {
  const { data } = await api.get(`/auth/jira/${projectId}`);
  return data;
}

// Jira 최초 설정 (POST)
export async function initJira(req: JiraInitRequest): Promise<JiraInitResponse> {
  await api.post(`/auth/jira/init`, req);
}

// Jira 정보 수정 (PATCH)
export async function updateJiraInfo(
  projectId: number,
  req: JiraInfoUpdateRequest
): Promise<JiraInfoResponse> {
  const { data } = await api.patch(`/auth/jira/${projectId}`, req);
  return data;
}

// Jira 이슈 생성
export async function createJiraIssue(req: CreateJiraIssueReq): Promise<CreateJiraIssueRes> {
  const { data } = await api.post("/auth/jira/create", req);
  return data;
}