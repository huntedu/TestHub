// src/api/client.ts
// axios 공용 클라이언트
import axios, { AxiosError } from 'axios';
import { getToken, setToken } from '@/utils/jwt';

const BASE_URL = import.meta.env.VITE_WAS_URL;

export const api = axios.create({
  baseURL: BASE_URL+'/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json'},
});

// ===== 토큰 추가 인터셉터 (나중에 등록 → 먼저 실행) =====
api.interceptors.request.use((config) => {
  const token = getToken();
  
  // /public → 인증 제거
  if (config.url?.startsWith("/public")) {
    if (config.headers && typeof (config.headers as any).delete === 'function') {
      (config.headers as any).delete("Authorization");
    } else {
      delete (config.headers as any)["Authorization"];
    }
    return config;
  }
  
  // 나머지 전부 → 인증 필요 (토큰이 있으면 추가)
  if (token) {
    const bearer = token.startsWith("Bearer ") ? token : `Bearer ${token}`;
    
    // AxiosHeaders를 안전하게 설정하는 방법
    // 1. AxiosHeaders 객체인 경우 set 메서드 사용
    if (config.headers && typeof (config.headers as any).set === 'function') {
      (config.headers as any).set('Authorization', bearer);
    } 
    // 2. 일반 객체인 경우 직접 할당
    else if (config.headers) {
      (config.headers as any)['Authorization'] = bearer;
    }
    // 3. headers가 없으면 새로 생성
    else {
      config.headers = { Authorization: bearer } as any;
    }
  }
  
  return config;
});

export type ApiError = { status: number; message: string };

// 응답 데이터에서 message를 안전하게 추출하기 위한 타입 가드
function hasMessage(v: unknown): v is { message: string } {
  return typeof v === 'object' && v !== null && 'message' in v &&
         typeof (v as Record<string, unknown>).message === 'string';
}

function normalizeError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<unknown>;
    const status = err.response?.status ?? 0;
    const data = err.response?.data;
    const message =
      typeof data === 'string'
        ? data
        : hasMessage(data)
          ? data.message
          : err.message;
    return { status, message };
  }
  return { status: 0, message: 'Unknown error' };
}

api.interceptors.response.use(
  (res) => {
    return res;
  },
  async (err) => {
    const original = err?.config as (typeof api.defaults) & { _retry?: boolean };
    const { config, response } = err || {};

    const status = response?.status as number | undefined;

    // 401/403에서 access token 만료 문구면 1회 리프레시 후 원요청 재시도
    // 단, /auth/user/profile-complete는 OAuth 회원가입 완성 단계이므로 refresh 건너뜀
    const shouldSkipRefresh = config?.url?.includes('/profile-complete');
    
    if ((status === 401 || status === 403) && !original?._retry && (config?.url?.startsWith('/auth') ?? false) && !shouldSkipRefresh) {
      original._retry = true;
      try {
        const refreshRes = await api.post('/public/refresh', null, { withCredentials: true });
        // 토큰 추출 (헤더/바디 모두 대응)
        const headers = refreshRes.headers as Record<string, string | undefined>;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tokenFromBody = typeof refreshRes.data === 'object' && refreshRes.data ? (refreshRes.data as any).accessToken : undefined;
        const token = headers['authorization']?.replace(/^Bearer\s+/i, '') ?? headers['accessToken'] ?? headers['accesstoken'] ?? headers['access-token'] ?? tokenFromBody;
        if (token) {
          // 새 토큰 저장 (인터셉터가 자동으로 Authorization 헤더에 추가함)
          setToken(token);
          // 원요청 재시도 시 인터셉터가 자동으로 새 토큰을 헤더에 추가함
        }
        // 원요청 재시도
        return api(original as unknown as Record<string, unknown>);
      } catch {
        // refresh 실패 시 그대로 에러 노말라이즈
        return Promise.reject(normalizeError(err));
      }
    }

    return Promise.reject(normalizeError(err));
  }
);
