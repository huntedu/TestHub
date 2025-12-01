// src/components/common/RoleProtectedRoute.tsx
import { Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getToken, isTokenExpired, parseToken, getUserTypeFromRole } from '@/utils/jwt';
import { PATH } from '@/app/path';

type Props = {
	children: React.ReactNode;
	allowed: Array<'DEVELOPER' | 'TESTER' | 'USER'>;
};

/**
 * 역할 기반 보호 라우트
 * - 토큰 없거나 만료 → 로그인으로
 * - 역할 일치 엑스 → 역할에 맞는 홈으로 리다이렉트
 */
export default function RoleProtectedRoute({ children, allowed }: Props) {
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

	if (!token || isTokenExpired(token)) {
		return <Navigate to={PATH.landing.login} replace />;
	}

	const decoded = parseToken(token);
	const userType = decoded?.role ? getUserTypeFromRole(decoded.role) : null;

	if (!userType) {
		return <Navigate to={PATH.landing.login} replace />;
	}

	if (!allowed.includes(userType)) {
		// 역할에 맞는 기본 페이지로 보냄
		if (userType === 'DEVELOPER') {
			return <Navigate to={PATH.devdashboard.home} replace />;
		}
		if (userType === 'TESTER') {
			return <Navigate to={PATH.testinfo.home} replace />;
		}
		// USER는 로그인페이지 이동동
		return <Navigate to={PATH.landing.login} replace />;
	}

	return <>{children}</>;
}


