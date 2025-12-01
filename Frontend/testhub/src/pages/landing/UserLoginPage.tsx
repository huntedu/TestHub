// src/pages/landing/UserLoginPage.tsx
import LabeledInput from '@/components/testinfo/LabeledInput';
import AuthButton from '@/components/testinfo/AuthButton';
import LandingHeader from '@/components/landing/LandingHeader';
import { Link, useNavigate } from 'react-router-dom';
import { PATH } from '@/app/path';
import { useState, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { login } from '@/api/auth';
import { redirectToGoogleOAuth } from '@/api/auth';
import { api, type ApiError } from '@/api/client';
import { useProjectStore } from '@/store/useProjectStore';
import { parseToken, getUserTypeFromRole, setToken, clearAuthToken } from '@/utils/jwt';
import { Eye, EyeOff } from 'lucide-react';

export default function UserLoginPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const refreshProjects = useProjectStore((s) => s.refreshProjects);
    const emailInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        emailInputRef.current?.focus();
    }, []);

    const handleLogin = async () => {
        if (!email.trim()) return toast.error('이메일을 입력하세요');
        if (!password) return toast.error('비밀번호를 입력하세요');
        setLoading(true);
        try {
            // 일반 로그인 전에 기존 토큰 제거 (구글 로그인 토큰 등)
            // notify: false - 로그인 중 토큰 교체이므로 CustomEvent 발생 안 함
            clearAuthToken({ notify: false });
            delete (api.defaults.headers.common as Record<string, unknown>)['Authorization'];
            
            const { token } = await login({ loginId: email.trim(), password });
            if (!token) {
                toast.error('토큰을 받지 못했습니다');
                return;
            }
            
            // 새 토큰 저장 (인터셉터가 자동으로 Authorization 헤더에 추가함)
            setToken(token);

            // accessToken에서 role 추출하여 UserType 판단
            const decoded = parseToken(token);
            if (!decoded || !decoded.role) {

                navigate(PATH.testinfo.home);
                return;
            }
            
            const userType = getUserTypeFromRole(decoded.role);
            
            if (userType === 'DEVELOPER') {
                await refreshProjects();
                navigate(PATH.devdashboard.home);
                return;
            }
            if (userType === 'TESTER') {
                navigate(PATH.testinfo.home);
                return;
            }

            navigate(PATH.testinfo.home);
        } catch (e) {
            const err = e as ApiError;
            // 백엔드가 보내는 메시지를 그대로 표시 (401: "이메일 혹은 비밀번호가 올바르지 않습니다", 403: "계정이 잠겼습니다. 비밀번호를 변경해주세요.")
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
		<div className='min-h-screen flex flex-col'>
			<LandingHeader />
			<div className='flex-1 flex items-center justify-center'>
				<div className='relative w-[396px] bg-white rounded-[12px] shadow-[0_8px_32px_rgba(0,0,0,0.08)] px-6 pt-[45px] pb-[30px]'>
				<form className='flex flex-col space-y-[15px] px-[20px]' onSubmit={(e) => { e.preventDefault(); handleLogin(); }}>
					<LabeledInput ref={emailInputRef} label='이메일' placeholder='이메일을 입력하세요' value={email} onChange={setEmail} />
					<div className='flex flex-col space-y-[8px]'>
						<label className='text-body font-bold'>비밀번호</label>
						<div className='relative'>
							<LabeledInput 
								label='' 
								type={showPassword ? 'text' : 'password'} 
								placeholder='비밀번호를 입력하세요' 
								value={password} 
								onChange={setPassword}
								className='pr-10'
							/>
							<button
								type='button'
								onClick={() => setShowPassword(!showPassword)}
								className='absolute right-3 top-1/2 translate-y-[calc(-50%+4px)] text-gray-500 hover:text-gray-700 transition-colors'
								aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
							>
								{showPassword ? (
									<EyeOff className='w-4 h-4' />
								) : (
									<Eye className='w-4 h-4' />
								)}
							</button>
						</div>
					</div>

					<div className='flex flex-col space-y-[8px] mt-[15px] mb-[20px]'>
						<AuthButton type='submit' variant='primary' onClick={handleLogin} disabled={loading}>로그인</AuthButton>
						<AuthButton 
							variant='gray' 
							className='gap-[5px]' 
							onClick={redirectToGoogleOAuth}
						>
							<img src='https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg' alt='google' className='w-[12px] h-[12px]' />
							구글 로그인
						</AuthButton>
					</div>

					<div className='flex justify-center gap-[60px]'>
						<Link
							to={PATH.landing.resetPassword}
							className='text-caption text-[var(--color-primary)]'
							style={{ transform: 'translateX(-5px)' }}
						>
							비밀번호 찾기
						</Link>
						<Link
							to={PATH.landing.signup}
							className='text-caption text-[var(--color-primary)]'
							style={{ transform: 'translateX(5px)' }}
						>
							회원가입 하기
						</Link>
					</div>
				</form>
				</div>
			</div>
		</div>
	);
}

