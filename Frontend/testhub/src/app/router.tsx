// src/app/route.tsx
import { createBrowserRouter, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import { PATH } from "./path.ts";
import DevLayout from "./layout/DevLayout";
import UserLayout from "./layout/UserLayout";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import RoleProtectedRoute from "@/components/common/RoleProtectedRoute";

// Lazy imports
const TestInfoPage = lazy(() => import("../pages/testinfo/TestInfoPage.tsx"));
const TestInfoDetailPage = lazy(() => import("../pages/testinfo/TestInfoDetailPage.tsx"));
const TestApplicationsPage = lazy(() => import("../pages/testinfo/TestApplicationsPage.tsx"));
const DevDashboardPage = lazy(() => import("../pages/devdashboard/DevDashBoardPage.tsx"));
const DevProjectDetailPage = lazy(() => import("../pages/devdashboard/DevProjectDetailPage.tsx"));

// ✅ 테스트 관련 페이지
const DevTestCreatePage = lazy(() => import("../pages/devdashboard/DevTestCreatePage.tsx"));
const DevTestEditPage   = lazy(() => import("../pages/devdashboard/DevTestEditPage.tsx"));
const DevTestDetailPage = lazy(() => import("../pages/devdashboard/DevTestDetailPage.tsx"));
const DevTestErrorDeduplicationPage = lazy(() => import("../pages/devdashboard/DevTestErrorDeduplicationPage.tsx"));
const DevTestAISummaryPage = lazy(() => import("../pages/devdashboard/DevTestAISummaryPage.tsx"));
const DevUserReportPage = lazy(() => import("../pages/devdashboard/DevUserReportPage.tsx"));
const DevJiraIntegrationGuidePage = lazy(() => import("../pages/devdashboard/DevJiraIntegrationGuidePage.tsx"));

// ✅ Landing 관련 페이지
const LandingPage = lazy(() => import("../pages/landing/LandingPage.tsx"));
const UserLoginPage = lazy(() => import("../pages/landing/UserLoginPage.tsx"));
const UserSignupPage = lazy(() => import("../pages/landing/UserSignupPage.tsx"));
const UserResetPasswordPage = lazy(() => import("../pages/landing/UserResetPasswordPage.tsx"));
const UserSocialOnboardingPage = lazy(() => import("../pages/landing/UserSocialOnboardingPage.tsx"));
const OAuthCallbackPage = lazy(() => import("../pages/landing/OAuthCallbackPage.tsx"));

// ✅ User pages (testinfo 폴더 내부)
const UserMyPage = lazy(() => import("../pages/testinfo/UserMyPage.tsx"));
const UserHelpPage = lazy(() => import("../pages/testinfo/UserHelpPage.tsx"));
const UserSettingsPage = lazy(() => import("../pages/testinfo/UserSettingsPage.tsx"));
const TesterGuidePage = lazy(() => import("../pages/testinfo/TesterGuidePage.tsx"));
// Suspense 래퍼
const S = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<LoadingSpinner />}>{children}</Suspense>
);

// ✅ 라우터 설정
export const router = createBrowserRouter([
  // 🧱 개발자 플랫폼 (인증 필요)
  {
    path: PATH.devdashboard.home,
    element: (
      <RoleProtectedRoute allowed={['DEVELOPER']}>
        <DevLayout />
      </RoleProtectedRoute>
    ),
    children: [
      // ✅ 인덱스 라우트에서 바로 대시보드 페이지 렌더
      { index: true, element: <S><DevDashboardPage /></S> },

      // 🔁 동적 세그먼트 이름을 ':projectId' 로 통일
      { path: ":projectId", element: <S><DevProjectDetailPage /></S> },
      { path: "jira/guide", element: <S><DevJiraIntegrationGuidePage /></S>},
      // ---------- 테스트 관련 하위 경로 ----------
      { path: ":projectId/tests/new", element: <S><DevTestCreatePage /></S> },
      { path: ":projectId/tests/:testId", element: <S><DevTestDetailPage /></S> },
      { path: ":projectId/tests/:testId/edit", element: <S><DevTestEditPage /></S> },
      { path: ":projectId/tests/:testId/deduplication", element: <S><DevTestErrorDeduplicationPage /></S> },
      { path: ":projectId/tests/:testId/ai", element: <S><DevTestAISummaryPage /></S> },
      { path: ":projectId/tests/:testId/report/:userId", element: <S><DevUserReportPage /></S> },
      // -----------------------------------------
    ],
  },
  
  // 🏠 랜딩 & 인증 페이지 (레이아웃 없음)
  {
    path: "/",
    element: <S><LandingPage /></S>
  },
  {
    path: "/login",
    element: <S><UserLoginPage /></S>
  },
  {
    path: "/signup",
    element: <S><UserSignupPage /></S>
  },
  {
    path: "/reset-password",
    element: <S><UserResetPasswordPage /></S>
  },
  {
    path: "/onboarding",
    element: <S><UserSocialOnboardingPage /></S>
  },
  {
    path: "/oauth/callback",
    element: <S><OAuthCallbackPage /></S>
  },

  // 👤 사용자 플랫폼 (UserLayout, 인증 필요)
  {
    path: "/user",
    element: (
      <RoleProtectedRoute allowed={['TESTER']}>
        <UserLayout />
      </RoleProtectedRoute>
    ),
    children: [
      { path: "mypage", element: <S><UserMyPage /></S> },
      { path: "help", element: <S><UserHelpPage /></S> },
      { path: "settings", element: <S><UserSettingsPage /></S> },
      { path: "guide", element: <S><TesterGuidePage /></S>},
      { path: "applications", element: <S><TestApplicationsPage /></S>},
    ],
  },

  // 📋 테스트 공고 페이지 (인증 필요)
  {
    path: PATH.testinfo.home,
    element: (
      <RoleProtectedRoute allowed={['TESTER']}>
        <UserLayout />
      </RoleProtectedRoute>
    ),
    children:[
       { index: true, element: <S><TestInfoPage /></S> },
         { path: ":id", element: <S><TestInfoDetailPage /></S> },
    ],
  },

  // ❌ 404 → 랜딩 페이지로 리디렉션
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);
