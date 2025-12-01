// src/api/announcement/types.ts
// 프로젝트 공고(테스트) 관련 타입

export type AnnouncementDto = {
  title: string;
  announcementId: number;
  testStartDate: string; // ISO
  testEndDate: string;   // ISO
  reportCount: number;
  announcementStatus: 'COMPLETED' | 'IN_PROGRESS' | string;
  testAnnounceState: 'COMPLETED' | 'IN_PROGRESS' | string;
};

// 상세 조회 응답
export type AnnouncementDetail = {
  title: string;
  representativeURL?: string; // 이미지 경로 또는 URL
  description: string;
  testGoals: string[];
  testNotices: string[];
  createdAt: string;      // ISO
  testEndDate: string;    // ISO
  recruitEndDate: string; // ISO
  testLink: string;
  testParticipants: number;
  testMaxApplicant: number;
  testPayment: number;
  representativeOriginName?: string; // 원본 파일명
  announcementStatus?: 'COMPLETED' | 'IN_PROGRESS' | string; // 공고 상태
};

// 공고 생성 요청 바디 (필수 필드 포함)
export type CreateAnnouncementBody = {
  title: string;
  projectId: number;
  description: string;
  testGoals: string[];     // 필수
  testNotices: string[];   // 선택
  testEndDate: string;     // ISO
  recruitEndDate: string;  // ISO
  testMaxApplicant: number;
  testPayment: number;
  testLink: string;        // 필수
};

// 공고 수정 요청 바디 (미포함 필드는 변경 없음)
export type UpdateAnnouncementBody = {
  title?: string;
  description?: string;
  testGoals?: string[];
  testNotices?: string[];
  testEndDate?: string;
  recruitEndDate?: string;
  testMaxApplicant?: number;
  testPayment?: number;
  testLink?: string;
};

// 사진 명세 기반: /api/auth/announcement 목록 조회 (sortBy, filter, page, size)
export type AnnouncementListParams = {
  sortBy: 'LATEST' | 'OLDEST';
  filter: 'ALL' | 'IN_PROGRESS' | 'CLOSED';
  page: number;   // 0-based
  size: number;   // page size
};

export type PagedResponse<T> =
  | {
      content: T[];
      totalPages?: number;
      totalElements?: number;
      number?: number; // current page (0-based)
      size?: number;
    }
  | T[]; // 혹시 배열만 내려오는 경우 대응

export type JiraStatus = 'NONE' | 'CREATED' | 'PROGRESS' | 'DONE';

export type ErrorSeverity = 'LOWEST' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';


  // 전체 리포트 AI 요약 (getAnnouncementSummaryAsMap)
export type AnnouncementAISummaryItem = {
  nickName: string;
  index: number;
  errorId: number;
  status?: JiraStatus;
  errorSeverity: ErrorSeverity;
};


export type AnnouncementAISummaryGroup = {
  summaryId: number;
  title: string;
  items: AnnouncementAISummaryItem[];
};

export type AnnouncementAISummaryMap = Record<string, AnnouncementAISummaryGroup>;

// 공고별 에러 상세 정보
export type ErrorDetail = {
  imageUrl: string;
  videoUrl: string;
  comment: string;
};