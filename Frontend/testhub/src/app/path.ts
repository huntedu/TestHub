// src/app/path.ts
export const PATH = {
  root: "/",
  testinfo: {
    home: "/testinfo",
    detail: (id: string | number) => `/testinfo/${id}`,
  },
  devdashboard: {
    home: "/devdashboard",
    // 프로젝트 상세
    project: (projectId: string | number) => `/devdashboard/${projectId}`,

    // 테스트 공고 등록 (프로젝트 내 새 테스트)
    testNew: (projectId: string | number) => `/devdashboard/${projectId}/tests/new`,
    // 테스트 상세
    testDetail: (projectId: string | number, testId: string | number) => `/devdashboard/${projectId}/tests/${testId}`,
    // 테스트 공고 수정
    testEdit: (projectId: string | number, testId: string | number) => `/devdashboard/${projectId}/tests/${testId}/edit`,
    // 에러 중복 제거
    testErrorDeduplication: (projectId: string | number, testId: string | number) => `/devdashboard/${projectId}/tests/${testId}/deduplication`,
    // 특정 유저 리포트
    testUserReport: (
      projectId: string | number,
      testId: string | number,
      userId: string | number
    ) => `/devdashboard/${projectId}/tests/${testId}/report/${userId}`,
  },
  landing: {
    home: "/",
    login: "/login",
    signup: "/signup",
    resetPassword: "/reset-password",
    onboarding: "/onboarding",
    oauthCallback: "/oauth/callback",
  },
  user: {
    mypage: "/user/mypage",
    help: "/user/help",
    settings: "/user/settings",
    applications: "/user/applications",
  },
} as const;
