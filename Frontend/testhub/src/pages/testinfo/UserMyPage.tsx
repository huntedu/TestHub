// src/pages/testinfo/UserMyPage.tsx
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { PencilLine, X} from 'lucide-react';
import TestInfoNavbar from '@/components/testinfo/TestInfoNavbar';

const defaultProfile = new URL('../../../assets/default_profile.png', import.meta.url).href;
const BASE_URL = import.meta.env.VITE_WAS_URL;

import {
  me,
  getUserAnnouncements,
  type UserAnnouncement,
  changeProfileImage,
  deleteProfileImage,
} from '@/api/auth';

import NicknameChangeModal from '@/components/testinfo/NicknameChangeModal';
import type { ApiError } from '@/api/client';



/* ============================================================
 *                     UserMyPage 컴포넌트
 * ============================================================ */

export default function UserMyPage() {
  const [loading, setLoading] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);

  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [profileUrl, setProfileUrl] = useState<string | undefined>(undefined);
  const [_announces, setAnnounces] = useState<UserAnnouncement[]>([]);

  const [nickModalOpen, setNickModalOpen] = useState(false);
  const [isImageMenuOpen, setIsImageMenuOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageMenuRef = useRef<HTMLDivElement | null>(null)


  /* ---------------------- 초기 데이터 로딩 ---------------------- */

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [meRes, list] = await Promise.all([me(), getUserAnnouncements()]);

        setEmail(meRes.email);
        setNickname(meRes.nickname);

        const profilePath = meRes.profileImgPath?.trim();
        setProfileUrl(
          profilePath && profilePath !== 'null' && profilePath !== ''
            ? BASE_URL + profilePath
            : undefined
        );

        setAnnounces(list);
      } catch {
        toast.error('데이터 로딩 실패', { 
          description: '내 정보 또는 신청 내역을 불러오지 못했습니다.' 
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <TestInfoNavbar />

      <main className="flex-1 flex flex-col items-center px-[60px] py-[40px] bg-gray-100">
        <div className="w-full max-w-[880px] flex flex-col gap-[40px]">
          {/* ----------------------- 프로필 카드 ----------------------- */}
          <section className="bg-white border border-gray-300 rounded-[10px] shadow-sm pl-[25px] py-[16px] pr-[16px]">
            <h2 className="text-body font-semibold text-gray-900 mb-[12px]">프로필</h2>
            
            <div className="grid grid-cols-[80px_1fr] gap-x-[24px] items-center mb-[12px]">
              {/* 왼쪽: 프로필 이미지 */}
              <div className="relative w-[72px] h-[72px]" ref={imageMenuRef}>
                <div className="w-[72px] h-[72px] rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
                  <img
                    src={profileUrl || defaultProfile}
                    alt="User profile"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      if (e.currentTarget.src !== defaultProfile) {
                        e.currentTarget.src = defaultProfile;
                      }
                    }}
                  />
                </div>

                {/* 프로필 메뉴 버튼 */}
                <button
                  type="button"
                  onClick={() => setIsImageMenuOpen(!isImageMenuOpen)}
                  disabled={uploadingImg}
                  className="absolute -bottom-1 -right-1 bg-[#F4511E] hover:bg-[#e04010] disabled:opacity-60 disabled:cursor-not-allowed w-[26px] h-[26px] rounded-full flex items-center justify-center shadow-md transition-colors z-10"
                  aria-label="프로필 이미지 메뉴"
                >
                  <PencilLine className="w-[14px] h-[14px] text-white" strokeWidth={2} />
                </button>

                {/* 이미지 변경/삭제 드롭다운 */}
                {isImageMenuOpen && (
                  <div className="absolute top-full left-full ml-2 mt-2 w-40 bg-white rounded-md shadow-lg border border-gray-200 py-2 z-50">
                    <button
                      type="button"
                      onClick={() => {
                        setIsImageMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2 text-body text-gray-700 hover:bg-gray-50 transition-colors text-left"
                    >
                      <PencilLine className="w-4 h-4" strokeWidth={2} />
                      <span>이미지 변경</span>
                    </button>

                    {profileUrl && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteProfileImage();
                            setProfileUrl(undefined);
                            setIsImageMenuOpen(false);
                            toast.success('프로필 이미지가 삭제되었습니다.');
                          } catch (e) {
                            const err = e as ApiError;
                            // 백엔드가 보내는 메시지를 그대로 표시 (404: "유저가 존재하지 않습니다")
                            toast.error(err.message);
                          }
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-body text-red-600 hover:bg-red-50 transition-colors text-left"
                      >
                        <X className="w-4 h-4" strokeWidth={2} />
                        <span>이미지 삭제</span>
                      </button>
                    )}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      setUploadingImg(true);
                      const { profileImgPath } = await changeProfileImage(file);
                      setProfileUrl(BASE_URL + profileImgPath);
                      toast.success('프로필 이미지가 변경되었습니다.');
                    } catch (e) {
                      const err = e as ApiError;
                      // 백엔드가 보내는 메시지를 그대로 표시 (404: "유저가 존재하지 않습니다", 500: "이미지 저장 중 오류가 발생했습니다")
                      toast.error(err.message);
                    } finally {
                      setUploadingImg(false);
                      e.target.value = '';
                    }
                  }}
                  className="hidden"
                />
              </div>

              {/* 오른쪽: 이메일/닉네임 */}
              <div className="flex flex-col gap-[10px]">
                <p className="text-body text-gray-700">이메일 : {loading ? '...' : email}</p>
                <div className="flex items-center gap-[6px]">
                  <span className="text-body text-gray-700">
                    닉네임 : {loading ? '' : nickname}
                  </span>
                  {/* 닉네임 변경 버튼 */}
                  <button
                    type="button"
                    onClick={() => setNickModalOpen(true)}
                    className="p-[6px] rounded-[6px] bg-gray-100 hover:bg-gray-200 
                              border border-gray-300 flex items-center justify-center
                              transition-colors"
                    aria-label="닉네임 변경"
                  >
                    <PencilLine
                      className="w-[14px] h-[14px] text-gray-700"
                      strokeWidth={1.8}
                    />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div> {/* max-w wrapper 끝 */}
        </main>

{/* 닉네임 변경 모달 */}
<NicknameChangeModal
  open={nickModalOpen}
  onOpenChange={setNickModalOpen}
  initialNickname={nickname}
  onSuccess={(newNick) => setNickname(newNick)}
/>
</div>
  );
}