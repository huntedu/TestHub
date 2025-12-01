// src/pages/landing/OAuthCallbackPage.tsx
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/api/client';
import { PATH } from '@/app/path';
import { useProjectStore } from '@/store/useProjectStore';
import { parseToken, getUserTypeFromRole, getToken, setToken, clearAuthToken } from '@/utils/jwt';

export default function OAuthCallbackPage() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const refreshProjects = useProjectStore((s) => s.refreshProjects);

	useEffect(() => {
		// 에러 쿼리 파라미터 확인 (백엔드가 에러를 전달할 경우)
		const error = searchParams.get('error');
		
		if (error) {
			toast.error('로그인에 실패했습니다.');
			// URL에서 에러 파라미터 제거하고 리다이렉트
			window.history.replaceState({}, '', PATH.landing.login);
			navigate(PATH.landing.login, { replace: true });
			return;
		}
		
		// URL 쿼리 파라미터에서 토큰 받기 (백엔드가 리디렉션할 때 쿼리 파라미터로 전달)
		const token = searchParams.get('token');

		if (!token) {
			toast.error('로그인에 실패했습니다. 토큰을 받지 못했습니다.');
			// URL 정리 후 리다이렉트
			window.history.replaceState({}, '', PATH.landing.login);
			navigate(PATH.landing.login, { replace: true });
			return;
		}

		try {
			// JWT 디코딩하여 role 확인 (먼저 파싱하여 유효성 검증)
			const decoded = parseToken(token);

			if (!decoded || !decoded.role) {
				toast.error('토큰 파싱에 실패했습니다.');
				window.history.replaceState({}, '', PATH.landing.login);
				navigate(PATH.landing.login, { replace: true });
				return;
			}

			// role에서 UserType 추출
			const userType = getUserTypeFromRole(decoded.role);

			if (!userType) {
				toast.error('알 수 없는 사용자 유형입니다.');
				window.history.replaceState({}, '', PATH.landing.login);
				navigate(PATH.landing.login, { replace: true });
				return;
			}

			// 이미 처리된 토큰인지 확인 (리다이렉트 루프 방지)
			const existingToken = getToken();
			if (existingToken === token) {
				// 이미 처리된 토큰이면 URL만 정리하고 적절한 페이지로 이동
				let redirectPath: string;
				
				if (userType === 'DEVELOPER') {
					redirectPath = PATH.devdashboard.home;
					// DEVELOPER의 경우 프로젝트 목록도 갱신 (이미 처리된 토큰이어도 최신 정보 보장)
					refreshProjects().catch(() => {
						// 실패해도 리다이렉트는 진행
					});
				} else if (userType === 'USER') {
					redirectPath = PATH.landing.onboarding;
				} else {
					// TESTER (userType이 null인 경우는 위에서 이미 처리됨)
					redirectPath = PATH.testinfo.home;
				}
				
				window.history.replaceState({}, '', redirectPath);
				navigate(redirectPath, { replace: true });
				return;
			}

			// 구글 로그인 전에 기존 토큰 제거 (일반 로그인 토큰 등)
			// notify: false - 로그인 중 토큰 교체이므로 CustomEvent 발생 안 함
			clearAuthToken({ notify: false });
			delete (api.defaults.headers.common as Record<string, unknown>)['Authorization'];

			// 새로운 토큰 저장 (인터셉터가 자동으로 Authorization 헤더에 추가함)
			setToken(token);

			// role이 DEVELOPER이면 개발자 대시보드로 이동
			if (userType === 'DEVELOPER') {
				refreshProjects().then(() => {
					toast.success('로그인되었습니다');
					window.history.replaceState({}, '', PATH.devdashboard.home);
					navigate(PATH.devdashboard.home, { replace: true });
				}).catch(() => {
					toast.success('로그인되었습니다');
					window.history.replaceState({}, '', PATH.devdashboard.home);
					navigate(PATH.devdashboard.home, { replace: true });
				});
				return;
			}

			// URL에서 토큰 제거 (리다이렉트 루프 방지)
			let redirectPath: string;

			// role이 ROLE_USER이면 온보딩 페이지로 이동
			if (userType === 'USER') {
				toast.success('추가 정보를 입력해주세요');
				redirectPath = PATH.landing.onboarding;
			} else {
				// TESTER (userType이 null인 경우는 위에서 이미 처리됨)
				toast.success('로그인되었습니다');
				redirectPath = PATH.testinfo.home;
			}

			// URL에서 토큰 제거하고 리다이렉트
			window.history.replaceState({}, '', redirectPath);
			navigate(redirectPath, { replace: true });
		} catch (error) {
			toast.error('로그인 처리 중 오류가 발생했습니다.');
			window.history.replaceState({}, '', PATH.landing.login);
			navigate(PATH.landing.login, { replace: true });
		}
	}, [searchParams, navigate, refreshProjects]);

	return (
		<div className='min-h-screen flex items-center justify-center'>
			<div className='text-caption text-gray-600'>로그인 처리 중...</div>
		</div>
	);
}
