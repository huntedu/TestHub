// src/pages/landing/UserSignupPage.tsx
import LabeledInput from '@/components/testinfo/LabeledInput';
import AuthButton from '@/components/testinfo/AuthButton';
import { InputBar } from '@/components/common/InputBar';
import LandingHeader from '@/components/landing/LandingHeader';
import { Link, useNavigate } from 'react-router-dom';
import { PATH } from '@/app/path';
import { useState, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { signup, sendEmail, verifyEmail, checkId, login } from '@/api/auth';
import type { ApiError } from '@/api/client';
import { parseToken, getUserTypeFromRole, setToken, clearAuthToken } from '@/utils/jwt';
import { api } from '@/api/client';
import { useProjectStore } from '@/store/useProjectStore';

export default function UserSignupPage() {
    const navigate = useNavigate();
    const refreshProjects = useProjectStore((s) => s.refreshProjects);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirm, setPasswordConfirm] = useState('');
    const [nickname, setNickname] = useState('');
    const [code, setCode] = useState('');
    const [userType, setUserType] = useState<'TESTER' | 'DEVELOPER' | null>(null);
    const [loading, setLoading] = useState(false);
    const [emailVerified, setEmailVerified] = useState(false);
    const [codeSent, setCodeSent] = useState(false);
    const [sendingCode, setSendingCode] = useState(false);
    const [verifyingCode, setVerifyingCode] = useState(false);
    const [successCode, setSuccessCode] = useState<string | null>(null);
    const emailInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        emailInputRef.current?.focus();
    }, []);

    // 비밀번호 규칙 검증: 8자 이상, 영어 포함, 숫자 포함
    const validatePassword = (pwd: string): boolean => {
        // 8자 이상
        if (pwd.length < 8) return false;
        // 영어 포함 (대소문자)
        if (!/[a-zA-Z]/.test(pwd)) return false;
        // 숫자 포함
        if (!/[0-9]/.test(pwd)) return false;
        return true;
    };

    const handleSendCode = async () => {
        if (!email.trim()) return toast.error('이메일을 입력하세요');
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // 이메일 형식 검증용
        if (!emailRegex.test(email.trim())) {
            return toast.error('올바른 이메일 형식을 입력해주세요');
        }
        
        setSendingCode(true);
        try {
            await checkId(email.trim());
            await sendEmail(email.trim());
            setCodeSent(true);
            toast.success('인증코드가 전송되었습니다');
        } catch (e) {
            const err = e as ApiError;
            // 백엔드가 보내는 메시지를 그대로 표시 (409: "이메일이 존재합니다", 500: "메일 발송에 실패했습니다")
            toast.error(err.message);
        } finally {
            setSendingCode(false);
        }
    };

    const handleVerifyCode = async () => {
        if (!code.trim()) return toast.error('인증코드를 입력하세요');
        setVerifyingCode(true);
        try {
            const success = await verifyEmail(email.trim(), code.trim());
            setSuccessCode(success);
            setEmailVerified(true);
            toast.success('이메일 인증이 완료되었습니다');
        } catch (e) {
            const err = e as ApiError;
            // 백엔드가 보내는 메시지를 그대로 표시 (400: "이메일 혹은 코드가 올바르지 않습니다", "코드가 만료되었습니다", 500: "서버 내부 오류가 발생했습니다. 잠시 후 다시 시도해주세요.")
            toast.error(err.message);
        } finally {
            setVerifyingCode(false);
        }
    };

    const handleSignup = async () => {
        if (!email.trim()) return toast.error('이메일을 입력하세요');
        if (!emailVerified) return toast.error('이메일 인증을 완료하세요');
        if (!nickname.trim()) return toast.error('닉네임을 입력하세요');
        if (!password) return toast.error('비밀번호를 입력하세요');
        // 비밀번호 규칙 검증
        if (!validatePassword(password)) {
            return toast.error('비밀번호가 올바르지 않습니다');
        }
        if (password !== passwordConfirm) return toast.error('비밀번호가 일치하지 않습니다');
        if (!userType) return toast.error('유저 유형을 선택하세요');
        
        setLoading(true);
        try {
            // 회원가입 (successCode 사용)
            if (!successCode) {
                toast.error('이메일 인증을 완료하세요');
                return;
            }
            
            await signup({
                loginId: email.trim(),
                password,
                nickname: nickname.trim(),
                code: successCode,
                userType,
            });
            
            // toast.success('회원가입이 완료되었습니다');
            // navigate(PATH.landing.login);
            
            // 회원가입 성공 후 자동 로그인
            try {
                clearAuthToken({ notify: false });
                delete (api.defaults.headers.common as Record<string, unknown>)['Authorization'];
                
                const { token } = await login({ loginId: email.trim(), password });
                if (!token) {
                    toast.error('회원가입은 완료되었지만 로그인에 실패했습니다');
                    navigate(PATH.landing.login);
                    return;
                }
                
                // 토큰 저장
                setToken(token);
                
                // 토큰에서 role 추출하여 역할에 맞는 페이지로 이동
                const decoded = parseToken(token);
                if (!decoded || !decoded.role) {
                    toast.success('회원가입이 완료되었습니다');
                    navigate(PATH.testinfo.home);
                    return;
                }
                
                const decodedUserType = getUserTypeFromRole(decoded.role);
                
                if (decodedUserType === 'DEVELOPER') {
                    await refreshProjects();
                    toast.success('회원가입이 완료되었습니다');
                    navigate(PATH.devdashboard.home);
                    return;
                }
                if (decodedUserType === 'TESTER') {
                    toast.success('회원가입이 완료되었습니다');
                    navigate(PATH.testinfo.home);
                    return;
                }
                
                toast.success('회원가입이 완료되었습니다');
                navigate(PATH.testinfo.home);
            } catch (loginError) {
                // 회원가입은 성공했지만 로그인 실패
                const loginErr = loginError as ApiError;
                toast.error(`회원가입은 완료되었지만 로그인에 실패했습니다: ${loginErr.message || '알 수 없는 오류'}`);
                navigate(PATH.landing.login);
            }
        } catch (e) {
            const err = e as ApiError;
            // 백엔드가 보내는 메시지를 그대로 표시 (400: "이메일 혹은 코드가 올바르지 않습니다", "코드가 만료되었습니다", "비밀번호 형식이 올바르지 않습니다", 500: "서버 내부 오류가 발생했습니다. 잠시 후 다시 시도해주세요.")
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
				<form className='flex flex-col space-y-[15px] px-[20px]' onSubmit={(e) => { e.preventDefault(); handleSignup(); }}>
					<div className='flex flex-col space-y-[8px]'>
						<label className='text-body font-bold'>이메일</label>
						<div className='flex items-center gap-[8px]'>
							<InputBar
								ref={emailInputRef}
								textSize='caption'
								borderColor='gray-300'
								className='flex-1 !rounded-[8px] !bg-[#F6F6F6] !h-[28px] !py-0 px-4 [text-indent:2px]'
								placeholder='이메일을 입력하세요'
								value={email}
								onChange={setEmail}
								disabled={sendingCode || verifyingCode || loading || emailVerified}
							/>
							<AuthButton
								type='button'
								className='w-auto px-3 !h-[28px] whitespace-nowrap min-w-[60px]'
								variant='primary'
								onClick={handleSendCode}
								disabled={sendingCode || verifyingCode || loading || emailVerified}
							>
								{sendingCode ? '전송 중' : codeSent ? '전송완료' : '인증'}
							</AuthButton>
						</div>
					</div>

					<div className='flex flex-col space-y-[8px]'>
						<label className='text-body font-bold'>이메일 인증코드</label>
						<div className='flex items-center gap-[8px]'>
							<InputBar
								textSize='caption'
								borderColor='gray-300'
								className='flex-1 !rounded-[8px] !bg-[#F6F6F6] !h-[28px] !py-0 px-4 [text-indent:2px]'
								placeholder='인증코드를 입력하세요'
								value={code}
								onChange={setCode}
								disabled={sendingCode || verifyingCode || loading || !codeSent || emailVerified}
							/>
							<AuthButton
								type='button'
								className='w-auto px-3 !h-[28px] whitespace-nowrap min-w-[60px]'
								variant='primary'
								onClick={handleVerifyCode}
								disabled={sendingCode || verifyingCode || loading || !codeSent || emailVerified}
							>
								{verifyingCode ? '확인 중' : emailVerified ? '인증완료' : '확인'}
							</AuthButton>
						</div>
					</div>

					<LabeledInput label='닉네임' placeholder='닉네임을 입력하세요' value={nickname} onChange={setNickname} />
					
					<div className='flex flex-col space-y-[8px]'>
						<LabeledInput label='비밀번호' type='password' placeholder='비밀번호를 입력하세요' value={password} onChange={setPassword} />
						<p className='text-[11px] text-gray-400 leading-relaxed -mt-[4px] pl-1'>
							<span className='inline-block mr-1.5'>•</span>8자 이상
							<span className='inline-block mx-1.5'>/</span>영어 포함
							<span className='inline-block mx-1.5'>/</span>숫자 포함
						</p>
					</div>
					
					<LabeledInput label='비밀번호 확인' type='password' placeholder='비밀번호를 다시 입력하세요' value={passwordConfirm} onChange={setPasswordConfirm} />

					<div className='flex items-center justify-center gap-[25px] mt-[5px]'>
						<label className='text-caption inline-flex items-center gap-2'>
							<input type='checkbox' className='w-3 h-3' checked={userType === 'DEVELOPER'} onChange={() => setUserType(userType === 'DEVELOPER' ? null : 'DEVELOPER')} /> 개발자 유저
						</label>
						<label className='text-caption inline-flex items-center gap-2'>
							<input type='checkbox' className='w-3 h-3' checked={userType === 'TESTER'} onChange={() => setUserType(userType === 'TESTER' ? null : 'TESTER')} /> 테스트 유저
						</label>
					</div>

					<div className='flex flex-col space-y-[8px] mt-[15px] mb-[20px]'>
						<AuthButton type='submit' variant='primary' onClick={handleSignup} disabled={loading}>
							{loading ? '회원가입 중...' : '회원가입'}
						</AuthButton>
					</div>

					<div className='flex justify-center'>
						<Link
							to={PATH.landing.login}
							className='text-caption text-[var(--color-primary)]'
						>
							로그인 하기
						</Link>
					</div>
				</form>
				</div>
			</div>
		</div>
	);
}
