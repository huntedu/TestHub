import LabeledInput from '@/components/testinfo/LabeledInput';
import AuthButton from '@/components/testinfo/AuthButton';
import LandingHeader from '@/components/landing/LandingHeader';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PATH } from '@/app/path';
import { toast } from 'sonner';
import { completeOAuthProfile } from '@/api/auth';
import { useProjectStore } from '@/store/useProjectStore';
import { setToken } from '@/utils/jwt';
// import { api } from '@/api/client';

export default function UserSocialOnboardingPage() {
    const navigate = useNavigate();
    const refreshProjects = useProjectStore((s) => s.refreshProjects);
    const [nickname, setNickname] = useState('');
    const [userType, setUserType] = useState<'TESTER' | 'DEVELOPER' | null>(null);
    const [loading, setLoading] = useState(false);

    const handleComplete = async (e?: FormEvent) => {
        e?.preventDefault();
        
        if (!nickname.trim()) return toast.error('닉네임을 입력하세요');
        if (!userType) return toast.error('유저 유형을 선택하세요');
        
        setLoading(true);
        try {
            // OAuth 프로필 완성 API 호출 (백엔드에 userType 저장)
            // 백엔드가 새 토큰을 반환할 수 있으므로 확인
            const newToken = await completeOAuthProfile({
                nickname: nickname.trim(),
                userType: userType,
            });

            // 백엔드가 새 토큰을 반환한 경우 저장 (인터셉터가 자동으로 Authorization 헤더에 추가함)
            if (newToken) {
                setToken(newToken);
            }
            // 새 토큰이 없으면 현재 토큰 유지 (백엔드가 role을 업데이트했으므로, 다음 요청에서 자동으로 반영됨)

            // 온보딩 페이지에서는 토큰의 role을 확인하지 않고, 사용자가 선택한 userType에 따라 바로 이동
            if (userType === 'DEVELOPER') {
                await refreshProjects();
                toast.success('회원가입이 완료되었습니다');
                navigate(PATH.devdashboard.home);
            } else {
                toast.success('회원가입이 완료되었습니다');
                navigate(PATH.testinfo.home);
            }
        } catch (error) {
            toast.error('회원가입 완료에 실패했습니다');
        } finally {
            setLoading(false);
        }
    };

    return (
		<div className='min-h-screen flex flex-col'>
			<LandingHeader />
			<div className='flex-1 flex items-center justify-center'>
				<div className='relative w-[360px] bg-white rounded-[12px] shadow-[0_8px_32px_rgba(0,0,0,0.08)] px-6 pt-[45px] pb-[30px]'>
				<form className='flex flex-col space-y-[15px] px-[20px]' onSubmit={handleComplete}>
					<LabeledInput label='닉네임' placeholder='닉네임을 입력하세요' value={nickname} onChange={setNickname} />
					<div className='flex items-center justify-center gap-[25px]'>
						<label className='text-caption inline-flex items-center gap-2'>
							<input type='checkbox' className='w-3 h-3' checked={userType === 'DEVELOPER'} onChange={() => setUserType(userType === 'DEVELOPER' ? null : 'DEVELOPER')} /> 개발자 유저
						</label>
						<label className='text-caption inline-flex items-center gap-2'>
							<input type='checkbox' className='w-3 h-3' checked={userType === 'TESTER'} onChange={() => setUserType(userType === 'TESTER' ? null : 'TESTER')} /> 테스트 유저
						</label>
					</div>
					<div className='flex flex-col mt-[5px]'>
						<AuthButton type='submit' variant='primary' disabled={loading}>
							{loading ? '처리 중...' : '회원가입 완료'}
						</AuthButton>
					</div>
				</form>
				</div>
			</div>
		</div>
	);
}


