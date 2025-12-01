// src/components/common/ProtectedRoute.tsx
import { Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getToken, isTokenExpired } from '@/utils/jwt';
import { PATH } from '@/app/path';

/**
 * ProtectedRoute 컴포넌트
 * 
 * 
 * 1. localStorage에서 토큰을 가져옵니다
 * 2. 토큰이 없거나 만료되었으면 로그인 페이지로 리다이렉트합니다
 * 3. 토큰이 유효하면 자식 컴포넌트를 렌더링합니다
 * 
 * 사용 예시:
 * <Route path="/protected" element={<ProtectedRoute><ProtectedPage /></ProtectedRoute>} />
 */
export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
	const [, setForceUpdate] = useState(0);
	const token = getToken();

	// CustomEvent와 storage 이벤트로 토큰 변경 감지하여 강제 리렌더링
	useEffect(() => {
		const handleAuthChange = () => {
			setForceUpdate(prev => prev + 1);
		};

		// 같은 탭의 로그아웃 감지 (CustomEvent)
		window.addEventListener('authTokenCleared', handleAuthChange);
		
		// 다른 탭의 로그아웃 감지 (storage 이벤트)
		const handleStorageChange = (e: StorageEvent) => {
			if (e.key === 'accessToken') {
				handleAuthChange();
			}
		};
		window.addEventListener('storage', handleStorageChange);

		return () => {
			window.removeEventListener('authTokenCleared', handleAuthChange);
			window.removeEventListener('storage', handleStorageChange);
		};
	}, []);

	// 토큰이 없거나 만료되었으면 로그인 페이지로 리다이렉트
	if (!token || isTokenExpired(token)) {
		return <Navigate to={PATH.landing.login} replace />;
	}

	// 토큰이 유효하면 자식 컴포넌트 렌더링
	return <>{children}</>;
}

