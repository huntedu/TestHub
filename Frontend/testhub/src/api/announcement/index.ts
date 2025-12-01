// src/api/announcement/index.ts
// 프로젝트 공고(테스트) 관련 API
import axios, { AxiosError } from 'axios';
import { api, type ApiError } from '@/api/client';
import type {
  AnnouncementDto,
  AnnouncementDetail,
  CreateAnnouncementBody,
  UpdateAnnouncementBody,
  AnnouncementListParams,
  PagedResponse,
  AnnouncementAISummaryMap,
  ErrorDetail,
} from './types';

// 목록 조회
export async function getAnnouncementsByProject(projectId: number): Promise<AnnouncementDto[]> {
  const { data } = await api.get<AnnouncementDto[]>(`/auth/project/${projectId}/announcement`);
  return data;
}

// 사진 명세 기반: /api/auth/announcement 목록 조회 (sortBy, filter, page, size)
export async function getAnnouncements(params: AnnouncementListParams) {
  const { data } = await api.get<PagedResponse<Record<string, unknown>>>(`/auth/announcement`, { params });
  return data;
}

// 공고 상세 조회
export async function getAnnouncementDetail(announcementId: number): Promise<AnnouncementDetail> {
  const { data } = await api.get<AnnouncementDetail>(`/auth/announcement/${announcementId}`).catch((err) => {
    const e = err as AxiosError<{ message?: string }>;
    throw new Error(e.response?.data?.message ?? '공고 상세를 불러오지 못했습니다.');
  });
  return data;
}

// 공고 등록: multipart/form-data (image + fields)
export async function createAnnouncement(
  body: CreateAnnouncementBody,
  imageFile: File
): Promise<void> {
  const form = new FormData();

  form.append('announcement', JSON.stringify({
    title: String(body.title),
    projectId: Number(body.projectId),
    description: String(body.description),
    testGoals: Array.isArray(body.testGoals) ? body.testGoals : [],
    testNotices: Array.isArray(body.testNotices) ? body.testNotices : [],
    testEndDate: String(body.testEndDate),
    recruitEndDate: String(body.recruitEndDate),
    testMaxApplicant: Number(body.testMaxApplicant),
    testPayment: Number(body.testPayment),
    testLink: String(body.testLink).trim(),
  }));
  form.append('representativeImage', imageFile, imageFile.name);

  await api.post<void>('/auth/announcement', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).catch((err) => {
    const e = err as AxiosError<{ message?: string }>;
    throw new Error(e.response?.data?.message ?? '요청 처리 중 오류가 발생했습니다.');
  });
}

// 공고 수정: multipart/form-data (선택적 image + "announcement" JSON)
// - body에 포함된 필드만 갱신, 누락 필드는 변경 없음
export async function updateAnnouncement(
  announcementId: number,
  body: UpdateAnnouncementBody,
  imageFile?: File | null
): Promise<AnnouncementDetail> {
  const form = new FormData();

  // 빈 객체라도 "announcement"는 항상 넣어두는 게 안전
  form.append('announcement', JSON.stringify(body ?? {}));

  if (imageFile) {
    form.append('representativeImage', imageFile, imageFile.name);
  }

  const { data } = await api.put<AnnouncementDetail>(`/auth/announcement/${announcementId}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).catch((err) => {
    const e = err as AxiosError<{ message?: string }>;
    throw new Error(e.response?.data?.message ?? '수정 요청 처리 중 오류가 발생했습니다.');
  });

  return data;
}

/** 공고 URL 검증: GET /api/auth/announcement/validate-url?url= */
export async function validateAnnouncementUrl(url: string): Promise<void> {
  await api
    .get<void>('/auth/announcement/validate-url', {
      params: { url },
    })
    .catch((err) => {
      const e = err as ApiError;

      if (e.status === 400) {
        // 잘못된 URL일 때만 고정 문구 사용
        throw new Error('잘못된 URL입니다. 접속이 불가능한 링크예요.');
      }

      // 나머지 에러는 모두 공통 문구
      throw new Error('테스트 링크 검증 중 오류가 발생했습니다.');
    });
}

/** 공고 마감: PATCH /api/auth/announcement/{announcementId}/close */
export async function closeAnnouncement(announcementId: number): Promise<void> {
  await api.patch<void>(`/auth/announcement/${announcementId}/close`).catch((err) => {
    const e = err as AxiosError<{ message?: string }>;
    throw new Error(e.response?.data?.message ?? '공고 마감 중 오류가 발생했습니다.');
  });
}

/** 공고 삭제: DELETE /api/auth/project/{projectId}/announcement/{announcementId} */
export async function deleteAnnouncement(announcementId: number): Promise<void> {
  await api.delete<void>(`/auth/announcement/${announcementId}`).catch((err) => {
    const e = err as AxiosError<{ message?: string }>;
    throw new Error(e.response?.data?.message ?? '공고 삭제 중 오류가 발생했습니다.');
  });
}

/** 공고 신청: GET /api/auth/announcement/{announcementId}/apply */
export async function applyAnnouncement(announcementId: number): Promise<void> {
  await api.get<void>(`/auth/announcement/${announcementId}/apply`).catch((err) => {
    // client.ts의 normalizeError를 통해 변환된 ApiError 타입인지 확인
    if (err && typeof err === 'object' && 'status' in err && 'message' in err) {
      const apiError = err as { status: number; message: string };
      const status = apiError.status;
      const message = apiError.message;
      
      // 400 Bad Request: 이미 신청된 경우 또는 본인 공고 신청 시도
      if (status === 400) {
        // 백엔드 메시지에 "이미 신청" 관련 키워드가 있으면 "이미 신청하셨습니다."로 표시
        if (message.includes('이미 신청') || message.includes('이미 신청한') || message.includes('already')) {
          throw new Error('이미 신청하셨습니다.');
        }
        throw new Error(message);
      }
      // 409 Conflict: 이미 신청된 경우 (혹시 모를 경우 대비)
      if (status === 409) {
        throw new Error('이미 신청하셨습니다.');
      }
      // 404 Not Found: 유저/공고를 찾을 수 없음, 신청할 수 없음
      if (status === 404) {
        throw new Error(message);
      }
      
      throw new Error(message);
    }

    // AxiosError인 경우 (인터셉터를 거치지 않은 경우 대비)
    if (axios.isAxiosError(err)) {
      const e = err as AxiosError<{ message?: string } | string>;
      const status = e.response?.status;
      const responseData = e.response?.data;
      
      // 메시지 추출 (백엔드가 문자열로 직접 반환하거나 객체 형태로 반환 가능)
      let message = '신청 중 오류가 발생했습니다.';
      
      if (typeof responseData === 'string') {
        message = responseData;
      } else if (responseData && typeof responseData === 'object') {
        message = (responseData as { message?: string }).message ?? '신청 중 오류가 발생했습니다.';
      }
      
      // 400 Bad Request: 이미 신청된 경우 또는 본인 공고 신청 시도
      if (status === 400) {
        // 백엔드 메시지에 "이미 신청" 관련 키워드가 있으면 "이미 신청하셨습니다."로 표시
        if (message.includes('이미 신청') || message.includes('이미 신청한') || message.includes('already')) {
          throw new Error('이미 신청하셨습니다.');
        }
        throw new Error(message);
      }
      // 409 Conflict: 이미 신청된 경우 (혹시 모를 경우 대비)
      if (status === 409) {
        throw new Error('이미 신청하셨습니다.');
      }
      // 404 Not Found: 유저/공고를 찾을 수 없음, 신청할 수 없음
      if (status === 404) {
        throw new Error(message);
      }
      
      throw new Error(message);
    }
    
    // 그 외의 경우
    throw new Error('신청 중 오류가 발생했습니다.');
  });
  
}

// 전체 리포트 AI 요약: GET /api/auth/announcementAISummary/{announcementId}
export async function getAnnouncementSummaryAsMap(
  announcementId: number,
): Promise<AnnouncementAISummaryMap> {
  const { data } = await api
    .get<AnnouncementAISummaryMap>(`/auth/announcementAISummary/${announcementId}`)
    .catch((err) => {
      const e = err as AxiosError<{ message?: string }>;
      throw new Error(e.response?.data?.message ?? 'AI 요약을 불러오지 못했습니다.');
    });

  return data;
}

// 전체 리포트 AI 요약 삭제: DELETE /api/auth/announcementAISummary/summarys (body: { summaryIds })
export async function deleteAnnouncementSummaries(summaryIds: number[]): Promise<void> {
  await api
    .delete<void>('/auth/announcementAISummary/summarys', {
      data: summaryIds,
    })
    .catch((err) => {
      const e = err as AxiosError<{ message?: string }>;
      throw new Error(e.response?.data?.message ?? 'AI 요약 삭제 중 오류가 발생했습니다.');
    });
}

// 에러 상세 조회: GET /api/auth/error/{errorId}
export async function getErrorDetail(errorId: number): Promise<ErrorDetail> {
  const { data } = await api
    .get<ErrorDetail>(`/auth/error/${errorId}`)
    .catch((err) => {
      const e = err as AxiosError<{ message?: string }>;
      throw new Error(e.response?.data?.message ?? '에러 상세를 불러오지 못했습니다.');
    });

  return data;
}

// 에러 삭제 (하나): DELETE /api/auth/error/{errorId}
export async function deleteError(errorId: number): Promise<void> {
  await api
    .delete<void>(`/auth/error/${errorId}`)
    .catch((err) => {
      const e = err as AxiosError<{ message?: string }>;
      throw new Error(e.response?.data?.message ?? '에러 삭제 중 오류가 발생했습니다.');
    });
}

// 에러 삭제 (여러 개): DELETE /api/auth/error/errors (body: { errorIds })
export async function deleteErrors(errorIds: number[]): Promise<void> {
  await api
    .delete<void>('/auth/error/errors', {
      data: errorIds,
    })
    .catch((err) => {
      const e = err as AxiosError<{ message?: string }>;
      throw new Error(e.response?.data?.message ?? '에러 삭제 중 오류가 발생했습니다.');
    });
}

// 공고 중복 여부 확인
export async function getDuplicateStatus(announcementId: number): Promise<boolean> {
  const { data } = await api.get<boolean>(`/auth/announcement/${announcementId}/duplicate`, {
    withCredentials: true,
  });
  return data;
}

// 공고 중복 해결 처리
export async function markDuplicateTrue(announcementId: number): Promise<void> {
  await api.patch<void>(`/auth/announcement/${announcementId}/duplicate`, null, {
    withCredentials: true,
  });
}