import LabeledInput from '@/components/testinfo/LabeledInput';
import AuthButton from '@/components/testinfo/AuthButton';
import { InputBar } from '@/components/common/InputBar';
import LandingHeader from '@/components/landing/LandingHeader';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PATH } from '@/app/path';
import { toast } from 'sonner';
import { sendRecoverEmail, verifyRecoverEmail, recoverPassword } from '@/api/auth';
import type { ApiError } from '@/api/client';

export default function UserResetPasswordPage() {
	const navigate = useNavigate();

	const [email, setEmail] = useState('');
	const [code, setCode] = useState('');
	const [successCode, setSuccessCode] = useState<string | null>(null);
	const [password, setPassword] = useState('');
	const [passwordConfirm, setPasswordConfirm] = useState('');

	const [sending, setSending] = useState(false);
	const [verifying, setVerifying] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [emailSent, setEmailSent] = useState(false);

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

	const handleSendEmail = async () => {
		if (!email.trim()) return toast.error('이메일을 입력하세요');
		
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // 이메일 형식 검증용
		if (!emailRegex.test(email.trim())) {
			return toast.error('올바른 이메일 형식을 입력해주세요');
		}
		
		setSending(true);
		try {
			await sendRecoverEmail(email.trim());
			setEmailSent(true);
			toast.success('인증코드를 이메일로 발송했습니다');
		} catch (e) {
			const err = e as ApiError;
			// 백엔드가 보내는 메시지를 그대로 표시 (404: "이메일이 존재하지 않습니다", 500: "메일 발송에 실패했습니다")
			toast.error(err.message);
		} finally {
			setSending(false);
		}
	};

	const handleVerifyCode = async () => {
		if (!email.trim()) return toast.error('이메일을 입력하세요');
		if (!code.trim()) return toast.error('인증코드를 입력하세요');
		setVerifying(true);
		try {
			const success = await verifyRecoverEmail(email.trim(), code.trim());
			setSuccessCode(success);
			toast.success('인증코드가 확인되었습니다');
		} catch (e) {
			const err = e as ApiError;
			// 백엔드가 보내는 메시지를 그대로 표시 (400: "이메일 혹은 코드가 올바르지 않습니다", "코드가 만료되었습니다", 500: "서버 내부 오류가 발생했습니다. 잠시 후 다시 시도해주세요.")
			toast.error(err.message);
		} finally {
			setVerifying(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!email.trim()) return toast.error('이메일을 입력하세요');
		if (!successCode) return toast.error('이메일 인증을 완료하세요');
		if (!password.trim()) return toast.error('비밀번호를 입력하세요');
		// 비밀번호 규칙 검증
		if (!validatePassword(password)) {
			return toast.error('비밀번호가 올바르지 않습니다');
		}
		if (password !== passwordConfirm) return toast.error('비밀번호가 일치하지 않습니다');

		setSubmitting(true);
		try {
			await recoverPassword({
				loginId: email.trim(),
				password: password.trim(),
				code: successCode,
			});
			toast.success('비밀번호가 재설정되었습니다');
			navigate(PATH.landing.login);
		} catch (e) {
			const err = e as ApiError;
			// 백엔드가 보내는 메시지를 그대로 표시 (400: "이메일 혹은 코드가 올바르지 않습니다", "코드가 만료되었습니다", "비밀번호 형식이 올바르지 않습니다", 500: "서버 내부 오류가 발생했습니다. 잠시 후 다시 시도해주세요.")
			toast.error(err.message);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className='min-h-screen flex flex-col'>
			<LandingHeader />
			<div className='flex-1 flex items-center justify-center'>
				<div className='relative w-[396px] bg-white rounded-[12px] shadow-[0_8px_32px_rgba(0,0,0,0.08)] px-6 pt-[45px] pb-[30px]'>
					<form className='flex flex-col space-y-[15px] px-[20px]' onSubmit={handleSubmit}>
						<div className='flex flex-col space-y-[8px]'>
							<label className='text-body font-bold'>이메일</label>
							<div className='flex items-center gap-[8px]'>
								<InputBar
									textSize='caption'
									borderColor='gray-300'
									className='flex-1 !rounded-[8px] !bg-[#F6F6F6] !h-[28px] !py-0 px-4 [text-indent:2px]'
									placeholder='이메일을 입력하세요'
									value={email}
									onChange={setEmail}
									disabled={sending || verifying || submitting || !!successCode}
								/>
								<AuthButton
									type='button'
									className='w-auto px-3 !h-[28px] whitespace-nowrap min-w-[60px]'
									variant='primary'
									onClick={handleSendEmail}
									disabled={sending || verifying || submitting || !!successCode}
								>
									{sending ? '전송 중' : emailSent ? '전송완료' : '인증'}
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
									disabled={sending || verifying || submitting || !!successCode}
								/>
								<AuthButton
									type='button'
									className='w-auto px-3 !h-[28px] whitespace-nowrap min-w-[60px]'
									variant='primary'
									onClick={handleVerifyCode}
									disabled={sending || verifying || submitting || !!successCode}
								>
									{verifying ? '확인 중' : successCode ? '인증완료' : '확인'}
								</AuthButton>
							</div>
						</div>

						<div className='flex flex-col space-y-[8px]'>
							<LabeledInput
								label='비밀번호 재설정'
								type='password'
								placeholder='비밀번호를 입력하세요'
								value={password}
								onChange={setPassword}
								disabled={sending || verifying || submitting || !successCode}
							/>
							<p className='text-[11px] text-gray-400 leading-relaxed -mt-[4px] pl-1'>
								<span className='inline-block mr-1.5'>•</span>8자 이상
								<span className='inline-block mx-1.5'>/</span>영어 포함
								<span className='inline-block mx-1.5'>/</span>숫자 포함
							</p>
						</div>
						<LabeledInput
							label='비밀번호 확인'
							type='password'
							placeholder='비밀번호를 입력하세요'
							value={passwordConfirm}
							onChange={setPasswordConfirm}
							disabled={sending || verifying || submitting || !successCode}
						/>

						<div className='flex flex-col mt-[15px] mb-[20px]'>
							<AuthButton type='submit' variant='primary' disabled={sending || verifying || submitting || !successCode}>
								{submitting ? '처리 중...' : '비밀번호 재설정'}
							</AuthButton>
						</div>
					</form>
				</div>
			</div>
		</div>
	);
}


