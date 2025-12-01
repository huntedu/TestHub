import { useEffect, useState, type CSSProperties } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PATH } from "@/app/path";
import TextButton from '@/components/common/TextButton';
import { getAnnouncementDetail, applyAnnouncement } from '@/api/announcement';
import { getUserAnnouncements } from '@/api/auth';
import { toast } from 'sonner';
import type { AnnouncementDetail } from '@/api/announcement/types';
import TestInfoNavbar from '@/components/testinfo/TestInfoNavbar';
import TestApplyConfirmModal from '@/components/testinfo/TestApplyConfirmModal';

// Assets
const clipboardIcon = new URL('../../../assets/ClipboardIcon.png', import.meta.url).href;
const monitorIcon = new URL('../../../assets/MonitorIcon.png', import.meta.url).href;
const moneyIcon = new URL('../../../assets/MoneyIcon.png', import.meta.url).href;
const usersIcon = new URL('../../../assets/UsersIcon.png', import.meta.url).href;
const nullPhoto = new URL('../../../assets/nullPhoto.png', import.meta.url).href;

// Base URL for images (정적 리소스는 /api 없이 접근)
const IMAGE_BASE_URL = import.meta.env.VITE_WAS_URL ?? '';

// 날짜+시간 포맷팅 함수 (시만 표시)
function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  return `${year}.${month}.${day} ${hours}시`;
}

// 날짜 범위 포맷팅 함수 (시간 포함)
function formatDateRange(startDate: string, endDate: string): string {
  return `${formatDateTime(startDate)} - ${formatDateTime(endDate)}`;
}

type ApplyButtonContent = {
  label: string;
  disabled: boolean;
  className: string;
  style: CSSProperties;
};

export default function TestInfoDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState<AnnouncementDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmMode, setConfirmMode] = useState<'confirm' | 'done'>('confirm');
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  // 공고 상세 데이터 가져오기
  useEffect(() => {
    if (!id) {
      toast.error('공고 ID가 없습니다.');
      navigate(-1);
      return;
    }

    const announcementId = Number(id);
    if (!Number.isFinite(announcementId)) {
      toast.error('유효하지 않은 공고 ID입니다.');
      navigate(-1);
      return;
    }

    setLoading(true);
    getAnnouncementDetail(announcementId)
      .then((data) => {
        setDetail(data);
      })
      .catch((e: any) => {
        toast.error(e?.message ?? '공고를 불러오는데 실패했습니다.');
        navigate(-1);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id, navigate]);

  // 유저가 이미 신청한 공고인지 여부 확인
  useEffect(() => {
    if (!id) return;

    const announcementId = Number(id);
    if (!Number.isFinite(announcementId)) return;

    let active = true;

    getUserAnnouncements()
      .then((list: unknown) => {
        if (!active || !Array.isArray(list)) return;

        const applied = list.some((item: any) => {
          if (item == null || typeof item !== 'object') return false;
          // 백엔드에서 내려주는 키가 announcementId라는 전제로 체크
          if (typeof item.announcementId === 'number') {
            return item.announcementId === announcementId;
          }
          return false;
        });

        setAlreadyApplied(applied);
      })
      .catch(() => {
        // 신청 내역을 못 불러와도 기본 동작은 유지 (버튼만 일반 상태)
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleOpenConfirmModal = () => {
    if (!detail) return;
    if (!detail.announcementStatus && new Date(detail.recruitEndDate) <= new Date()) return;
    if (detail.announcementStatus === 'DONE') return;
    if (alreadyApplied) return;

    setConfirmMode('confirm');
    setApplyError(null);
    setConfirmModalOpen(true);
  };

  // 모달에서 "신청하기" 클릭 시
  const handleConfirmApply = async () => {
    if (!id) {
      toast.error('공고 ID가 없습니다.');
      return;
    }

    const announcementId = Number(id);
    if (!Number.isFinite(announcementId)) {
      toast.error('유효하지 않은 공고 ID입니다.');
      return;
    }

    setApplySubmitting(true);
    setApplyError(null);

    try {
      await applyAnnouncement(announcementId);
      toast.success('테스트 신청이 완료되었습니다.');

      const updatedData = await getAnnouncementDetail(announcementId);
      setDetail(updatedData);
      setAlreadyApplied(true);
      setConfirmMode('done');
    } catch (error: any) {
      setApplyError(error?.message ?? '신청 중 오류가 발생했습니다.');
    } finally {
      setApplySubmitting(false);
    }
  };

  const handleGoToMyPage = () => {
    setConfirmModalOpen(false);
    navigate(PATH.user.applications);
  };

  // 로딩 중 또는 데이터 없음
  if (loading || !detail) {
    return (
      <div className="min-h-screen bg-[#F8F6F5] px-6 py-4 flex items-center justify-center">
        <div className="text-caption text-gray-600">불러오는 중...</div>
      </div>
    );
  }

  // 이미지 URL 처리
  const thumbnailUrl = detail.representativeURL
    ? detail.representativeURL.startsWith('http')
      ? detail.representativeURL
      : `${IMAGE_BASE_URL}${detail.representativeURL}`
    : nullPhoto;

  // 날짜 계산
  const publicationPeriod = formatDateRange(detail.createdAt, detail.recruitEndDate);
  const testPeriod = formatDateRange(detail.createdAt, detail.testEndDate);

  // 모집 상태 확인 (announcementStatus 우선, 없으면 recruitEndDate 기준)
  const isRecruiting = detail.announcementStatus
    ? detail.announcementStatus === 'IN_PROGRESS'
    : new Date(detail.recruitEndDate) > new Date();

  const applyButtonContent: ApplyButtonContent = (() => {
    // 신청 불가한 테스트 -> 흰 배경 + gray-700 테두리/텍스트
    if (!isRecruiting) {
      return {
        label: '신청 불가한 테스트',
        disabled: true,
        className: 'cursor-default',
        style: {
          backgroundColor: '#FFFFFF',
          color: 'var(--color-gray-700)',
          border: '2px solid var(--color-gray-700)',
          height: '28px',
          padding: '0 24px',
        },
      };
    }

    // 이미 신청한 테스트 -> 흰 배경 + 주황 테두리/텍스트
    if (alreadyApplied) {
      return {
        label: '이미 신청한 테스트',
        disabled: true,
        className: 'cursor-default',
        style: {
          backgroundColor: '#FFFFFF',
          color: 'var(--color-primary)',
          border: '2px solid var(--color-primary)',
          height: '28px',
          padding: '0 24px',
        },
      };
    }

    // 신청 가능 -> 주황 배경 + 흰 텍스트
    return {
      label: '테스트 참여 신청하기',
      disabled: false,
      className: 'cursor-pointer',
      style: {
        backgroundColor: 'var(--color-primary)',
        color: '#FFFFFF',
        border: '2px solid var(--color-primary)',
        height: '28px',
        padding: '0 24px',
      },
    };
  })();

  return (
    <div className="min-h-screen bg-[#F8F6F5]">
      <TestInfoNavbar />

      <div className="px-6 py-4">
        <div className="max-w-[1000px] mx-auto bg-white rounded-[16px] shadow-[0_8px_32px_rgba(0,0,0,0.08)] p-[24px] relative mt-[5px]">
          {/* 상단: 모집 상태 + 프로젝트 명 + 신청 버튼 + 뒤로가기 */}
          <div className="flex items-center justify-between mb-[4px] pt-[15px]">
            <div className="flex items-center gap-[12px] ml-[20px]">
              <TextButton
                label={isRecruiting ? '모집중' : '모집완료'}
                variant={isRecruiting ? 'primary' : 'white'}
                disabled
                keepStyleOnDisabled
                className="cursor-default"
                style={
                  !isRecruiting
                    ? {
                        height: '28px',
                        fontSize: '12px',
                        fontWeight: 400,
                        backgroundColor: '#E0E0E0',
                        color: '#FFFFFF',
                        borderColor: '#E0E0E0',
                      }
                    : {
                        height: '28px',
                        fontSize: '12px',
                        fontWeight: 400,
                      }
                }
              />
              <h1 className="text-[20px] leading-[28px]" style={{ fontWeight: 700 }}>
                {detail.title}
              </h1>
            </div>
            <div className="flex items-center gap-[12px]">
              {/* 신청 버튼 영역 */}
              <button
                type="button"
                onClick={applyButtonContent.disabled ? undefined : handleOpenConfirmModal}
                disabled={applyButtonContent.disabled}
                className={`text-caption font-semibold rounded-[10px] flex items-center justify-center ${applyButtonContent.className}`}
                style={applyButtonContent.style}
              >
                {applyButtonContent.label}
              </button>

              {/* 뒤로가기 버튼 */}
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="w-[28px] h-[28px] flex items-center justify-center text-[20px] text-gray-700 hover:text-black"
                aria-label="닫기"
              >
                ✕
              </button>
            </div>
          </div>

          <p className="text-caption text-gray-700 mb-[16px] ml-[20px]">
            공고일 : {publicationPeriod}
          </p>

          {/* 2열 레이아웃: 좌측(썸네일 + 서비스 소개) / 우측(테스트 목표 + 테스트 유의사항) */}
          <div className="grid grid-cols-[1fr_1px_1fr] gap-[10px] mb-0">
            {/* 좌측: 썸네일 + 서비스 소개 */}
            <div
              className="flex flex-col"
              style={{ paddingBottom: 0, justifyContent: 'space-evenly', minHeight: '215px' }}
            >
              {/* 썸네일 */}
              {thumbnailUrl && thumbnailUrl !== nullPhoto ? (
                <div
                  className="rounded-[12px] overflow-hidden bg-gray-200 mb-[10px]"
                  style={{
                    width: 'calc(100% - 40px)',
                    marginLeft: '20px',
                    marginRight: '20px',
                    aspectRatio: '16 / 9',
                  }}
                >
                  <img src={thumbnailUrl} alt={detail.title} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div
                  className="bg-gray-300 rounded-[12px] mb-[10px]"
                  style={{
                    width: 'calc(100% - 40px)',
                    marginLeft: '20px',
                    marginRight: '20px',
                    aspectRatio: '16 / 9',
                    marginBottom: '0px',
                  }}
                />
              )}

              {/* 서비스 소개 */}
              <section
                style={{
                  marginBottom: '5px',
                  paddingTop: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-start',
                  marginTop: '-10px',
                  minHeight: '130px',
                }}
              >
                <h2
                  className="text-[16px] font-bold mb-[4px] pl-[20px]"
                  style={{ marginTop: 0 }}
                >
                  서비스 소개
                </h2>
                <div
                  className="text-gray-700 text-[14px]"
                  style={{
                    lineHeight: '1.5',
                    width: 'calc(100% - 40px)',
                    marginLeft: '20px',
                    marginRight: '20px',
                    marginBottom: 0,
                    minHeight: '84px',
                  }}
                >
                  {detail.description}
                </div>
              </section>
            </div>

            {/* 구분선 */}
            <div className="bg-gray-300" />

            {/* 우측: 테스트 목표 + 테스트 유의사항 */}
            <div
              className="flex flex-col justify-between"
              style={{ paddingRight: '30px', marginTop: '-2px', minHeight: '240px' }}
            >
              {/* 테스트 목표 */}
              <section
                className="flex flex-col justify-between"
                style={{ padding: '0 20px', minHeight: '108px' }}
              >
                <h2 className="text-[16px] font-bold" style={{ marginBottom: '6px' }}>
                  테스트 목표
                </h2>
                <ul
                  className="flex flex-col gap-[6px]"
                  style={{ margin: 0, paddingLeft: '18px', minHeight: '84px' }}
                >
                  {detail.testGoals.map((goal, index) => (
                    <li
                      key={index}
                      className="text-gray-700 text-[14px] flex items-start gap-[6px]"
                    >
                      <span className="text-gray-500 mt-[1px] text-[14px]">•</span>
                      <span className="text-[14px]">{goal}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* 테스트 유의사항 */}
              <section
                className="flex flex-col justify-between"
                style={{ padding: '0 20px', paddingBottom: 0, minHeight: '108px' }}
              >
                <h2 className="text-[16px] font-bold" style={{ marginBottom: '6px' }}>
                  테스트 유의사항
                </h2>
                <ul
                  className="flex flex-col gap-[6px]"
                  style={{ margin: 0, paddingLeft: '18px', minHeight: '84px' }}
                >
                  {detail.testNotices.map((notice, index) => (
                    <li
                      key={index}
                      className="text-gray-700 text-[14px] flex items-start gap-[6px]"
                    >
                      <span className="text-gray-500 mt-[1px] text-[14px]">•</span>
                      <span className="text-[14px]">{notice}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* 참여 안내 */}
              <section
                className="bg-[#F8F6F5] rounded-[12px] px-[18px] py-[12px] ml-[20px] flex items-center justify-center"
                style={{ marginTop: '1px', marginBottom: '-5px' }}
              >
                <p className="text-caption text-gray-700 leading-[1.5] text-center">
                  공고에 작성된 모든 <span style={{ fontWeight: 700 }}>내용을 확인 후</span> '테스트
                  참여 신청하기' 버튼을 클릭해주세요.
                </p>
              </section>
            </div>
          </div>

          {/* 구분선 */}
          <div className="h-[1px] bg-gray-300 mt-[20px] mb-[10px] mx-[25px]" />

          {/* 테스트 설명 */}
          <section className="mb-[-11px]">
            <div className="grid grid-cols-2 gap-[12px] pl-[25px] py-[10px]">
              {/* 테스트 일정 */}
              <div className="flex items-center gap-[12px]">
                <img src={clipboardIcon} alt="테스트 일정" className="w-[14px] h-[14px]" />
                <div className="flex items-center gap-[8px]">
                  <span className="text-caption text-gray-700">테스트 일정 :</span>
                  <span className="text-caption font-semibold">{testPeriod}</span>
                </div>
              </div>

              {/* 리워드 */}
              <div className="flex items-center gap-[12px] pl-[15px]">
                <div className="w-[14px] h-[14px] rounded-full bg-[#C8E6C9] flex items-center justify-center flex-shrink-0">
                  <img src={moneyIcon} alt="리워드" className="w-[8px] h-[8px]" />
                </div>
                <div className="flex items-center gap-[8px]">
                  <span className="text-caption text-gray-700">리워드 :</span>
                  <span className="text-caption font-semibold text-[#6EC26B]">
                    ₩{detail.testPayment.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* 디바이스 */}
              <div className="flex items-center gap-[12px]">
                <img src={monitorIcon} alt="디바이스" className="w-[14px] h-[14px]" />
                <div className="flex items-center gap-[8px]">
                  <span className="text-caption text-gray-700">디바이스 :</span>
                  <div className="flex items-center gap-[4px]">
                    <span className="text-caption font-semibold">데스크탑</span>
                  </div>
                </div>
              </div>

              {/* 참여인원 */}
              <div className="flex items-center gap-[12px] pl-[15px]">
                <img src={usersIcon} alt="참여인원" className="w-[14px] h-[14px]" />
                <div className="flex items-center gap-[8px]">
                  <span className="text-caption text-gray-700">참여인원 :</span>
                  <span className="text-caption font-semibold">
                    {detail.testParticipants} / {detail.testMaxApplicant}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* 테스트 신청 확인/완료 모달 */}
      <TestApplyConfirmModal
        open={confirmModalOpen}
        mode={confirmMode}
        submitting={applySubmitting}
        errorMessage={applyError}
        onClose={() => {
          if (applySubmitting) return;
          setConfirmModalOpen(false);
          setApplyError(null);
        }}
        onConfirmApply={handleConfirmApply}
        onGoToMyPage={handleGoToMyPage}
      />
    </div>
  );
}
