// src/hooks/useOAuthToken.ts
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
// import { api } from '@/api/client';
import { setToken } from '@/utils/jwt';

/**
 * OAuth 로그인 후 URL 쿼리 파라미터로 전달된 토큰을 처리하는 훅
 * @returns 토큰이 있었는지 여부
 */
export function useOAuthToken(): boolean {
  const [searchParams, setSearchParams] = useSearchParams();
  const token = searchParams.get('token');

  useEffect(() => {
    if (token) {
      // 토큰 저장 (인터셉터가 자동으로 Authorization 헤더에 추가함)
      setToken(token);

      // URL에서 토큰 파라미터 제거 (보안상 이유)
      searchParams.delete('token');
      setSearchParams(searchParams, { replace: true });
    }
  }, [token, searchParams, setSearchParams]);

  return Boolean(token);
}

