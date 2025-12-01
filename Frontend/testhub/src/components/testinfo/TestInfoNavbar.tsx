// src/components/testinfo/TestInfoNavbar.tsx
import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, LogOut, BookOpen  } from 'lucide-react';
import logo from '@/assets/TestHub.svg';
import { PATH } from '@/app/path';
import { api } from '@/api/client';
import { getToken, clearAuthToken } from '@/utils/jwt';

export default function TestInfoNavbar() {
	const navigate = useNavigate();
	const [isAuthed, setIsAuthed] = useState(false);
	const [isDropdownOpen, setIsDropdownOpen] = useState(false);
	const dropdownRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const sync = () => setIsAuthed(Boolean(getToken()));
		sync();
		
		// 1. 다른 탭의 변경 감지 (storage 이벤트)
		const handleStorageChange = (e: StorageEvent) => {
			if (e.key === 'accessToken') {
				sync();
			}
		};
		
		// 2. 같은 탭의 변경 감지 (CustomEvent)
		const handleCustomEvent = () => {
			sync();
		};
		
		window.addEventListener('storage', handleStorageChange);
		window.addEventListener('authTokenCleared', handleCustomEvent);
		
		return () => {
			window.removeEventListener('storage', handleStorageChange);
			window.removeEventListener('authTokenCleared', handleCustomEvent);
		};
	}, []);

	// 드롭다운 외부 클릭 시 닫기
	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
				setIsDropdownOpen(false);
			}
		};

		if (isDropdownOpen) {
			document.addEventListener('mousedown', handleClickOutside);
		}

		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
		};
	}, [isDropdownOpen]);

	const handleLogout = () => {
		clearAuthToken();
		// eslint-disable-next-line @typescript-eslint/no-dynamic-delete
		delete (api.defaults.headers.common as Record<string, unknown>)['Authorization'];
		setIsAuthed(false);
		setIsDropdownOpen(false);
		navigate(PATH.landing.login);
	};

	return (
		<header className='sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-200'>
			<div className='max-w-7xl mx-auto px-6 h-16 flex items-center justify-between'>
				{/* 좌측: 로고 */}
				<Link to={PATH.testinfo.home} className='flex-shrink-0'>
					<img src={logo} alt='TestHub Logo' className='h-10 w-auto cursor-pointer' />
				</Link>


				{/* 우측: 사용자 드롭다운 */}
				<div className='relative flex items-center gap-3' ref={dropdownRef}>
					<div className='flex items-center gap-2'>
						<Link
							to='/user/guide'
							className='px-2 py-1.5 bg-[var(--color-primary)] text-white rounded-md hover:opacity-90 transition-opacity flex items-center gap-1.5 text-caption shadow-sm'
						>
							<BookOpen className='w-3.5 h-3.5' strokeWidth={2} />
							<span>가이드</span>
						</Link>
						<Link
							to={PATH.user.applications}
							className='px-3 py-1.5 border border-[var(--color-primary)] text-[var(--color-primary)] rounded-md hover:bg-[var(--color-primary)] hover:text-white transition-colors text-caption shadow-sm font-medium'
						>
							테스트 진행하기
						</Link>
					</div>
					{isAuthed ? (
						<>
							{/* 사람 아이콘 동그라미 버튼 */}
							<button
								type='button'
								onClick={() => setIsDropdownOpen(!isDropdownOpen)}
								className='w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors flex items-center justify-center border border-gray-300'
								aria-label='사용자 메뉴'
							>
								<User className='w-5 h-5 text-gray-700' strokeWidth={2} />
							</button>

							{/* 드롭다운 메뉴 */}
							{isDropdownOpen && (
								<div className='absolute top-full right-0 mt-[5px] w-48 bg-white rounded-md shadow-lg border border-gray-200 py-2 z-50'>
									<Link
										to={PATH.user.mypage}
										onClick={() => setIsDropdownOpen(false)}
										className='flex items-center gap-3 px-4 py-2 text-body text-gray-700 hover:bg-gray-50 transition-colors'
									>
										<User className='w-4 h-4' strokeWidth={2} />
										<span>프로필</span>
									</Link>
									<button
										type='button'
										onClick={handleLogout}
										className='w-full flex items-center gap-3 px-4 py-2 text-body text-gray-700 hover:bg-gray-50 transition-colors'
									>
										<LogOut className='w-4 h-4' strokeWidth={2} />
										<span>로그아웃</span>
									</button>
								</div>
							)}
						</>
					) : (
						<Link
							to={PATH.landing.login}
							className='px-3 py-2 bg-[var(--color-primary)] text-white rounded-md hover:opacity-90 transition-opacity flex items-center gap-2 text-body'
						>
							<span>로그인</span>
						</Link>
					)}
				</div>
			</div>
		</header>
	);
}

