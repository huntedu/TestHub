// src/utils/jwt.ts
import { jwtDecode } from 'jwt-decode';
import type { UserType } from '@/api/auth';

type MyJwt = {
  category: string;
  username: string;
  role: string;
  profileComplete: boolean;
  exp: number;
};

export function parseToken(token: string): MyJwt | null {
  try {
    return jwtDecode<MyJwt>(token);
  } catch (e) {
    return null;
  }
}

// role에서 UserType 추출 (ROLE_TESTER -> TESTER, ROLE_DEVELOPER -> DEVELOPER, ROLE_USER -> USER)
export function getUserTypeFromRole(role: string): UserType | null {
  if (!role) {
    return null;
  }
  const upperRole = role.toUpperCase();
  
  if (upperRole === 'ROLE_TESTER' || upperRole === 'TESTER') {
    return 'TESTER';
  }
  if (upperRole === 'ROLE_DEVELOPER' || upperRole === 'DEVELOPER') {
    return 'DEVELOPER';
  }
  if (upperRole === 'ROLE_USER' || upperRole === 'USER') {
    return 'USER';
  }
  return null;
}

// 토큰 저장/읽기 유틸리티 (localStorage 사용)
// - 모든 탭과 창에서 로그인 상태 공유
// - 브라우저를 닫아도 로그인 상태 유지 (명시적으로 로그아웃하거나 토큰 만료까지)
const TOKEN_KEY = 'accessToken';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// 토큰 만료 여부 확인
export function isTokenExpired(token: string): boolean {
  try {
    const decoded = parseToken(token);
    if (!decoded || !decoded.exp) {
      return true;
    }
    // exp는 초 단위이므로 현재 시간(밀리초)을 초로 변환하여 비교
    const currentTime = Math.floor(Date.now() / 1000);
    return decoded.exp < currentTime;
  } catch {
    return true;
  }
}

// 로그아웃 처리 (토큰 제거)
// options.notify: CustomEvent 발생 여부 (기본값: true)
// - true: 실제 로그아웃 시 사용 (다른 컴포넌트에 알림)
// - false: 로그인 중 토큰 교체 시 사용 (알림 없음)
export function clearAuthToken(options?: { notify?: boolean }): void {
  removeToken();
  
  // 기본값: notify = true (로그아웃 시 알림)
  // 로그인 중 토큰 교체 시에는 notify = false
  if (options?.notify !== false) {
    window.dispatchEvent(new CustomEvent('authTokenCleared'));
  }
}

