// src/pages/devdashboard/DevTestDetailPage.tsx
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PATH } from '@/app/path';
import { Settings, AlarmClock, BookmarkX } from 'lucide-react';
import TextButton from '@/components/common/TextButton';
import { SearchBar } from '@/components/common/SearchBar';
import { FilterBar } from '@/components/common/FilterBar';
import ListTable from '@/components/common/ListTable';
import { DoneStateTag, BeforeStateTag } from '@/components/common/StateTag';
import { fetchApplicants, type Applicant } from '@/api/report/applicants';
import {
  getAnnouncementsByProject,
  deleteAnnouncement,
  closeAnnouncement,
  getAnnouncementSummaryAsMap,
  getDuplicateStatus,
} from '@/api/announcement';
import type { AnnouncementDto, AnnouncementAISummaryMap } from '@/api/announcement/types';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { useProjectStore } from '@/store/useProjectStore';
import { useLoadingStore } from '@/store/useLoadingStore';
import TestDeleteModal from '@/components/devdashboard/TestDeleteModal';
import DeleteConfirmModal from '@/components/common/DeleteConfirmModal';
import TestSettingModal from '@/components/devdashboard/TestSettingModal';
import AnnouncementCloseModal from '@/components/devdashboard/AnnouncementCloseModal';
import { toast } from 'sonner';

const TEST_DELETE_CONFIRM_SENTENCE = '복구가 불가능하며, 모든 리포트도 삭제됨을 인지함';

export default function DevTestDetailPage() {
  const navigate = useNavigate();
  const { projectId, testId } = useParams<{ projectId: string; testId?: string }>();

  const { items: projects, loaded, refreshProjects, getTitleById } = useProjectStore();
  const { startLoading, stopLoading } = useLoadingStore();

  const [projectName, setProjectName] = useState<string>('');
  const [testTitle, setTestTitle] = useState<string>('');
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [error, setError] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [sort, setSort] = useState<'latest' | 'oldest'>('latest');

  // AI 요약 / 중복 관련 숫자 & 상태
  const [aiSummaryCount, setAiSummaryCount] = useState<number>(0);
  const [duplicateErrorCount, setDuplicateErrorCount] = useState<number>(0);
  const [isDedupReviewed, setIsDedupReviewed] = useState<boolean>(false);

  // 테스트(공고) 완료 여부
  const [isTestCompleted, setIsTestCompleted] = useState(false);

  const [isTestDeleteOpen, setIsTestDeleteOpen] = useState(false);
  const [testDeleteConfirmText, setTestDeleteConfirmText] = useState('');
  const [isDeletingTest, setIsDeletingTest] = useState(false);
  const [testDeleteError, setTestDeleteError] = useState<string | null>(null);

  const [isSimpleConfirmOpen, setIsSimpleConfirmOpen] = useState(false);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCloseOpen, setIsCloseOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  // 모달 열릴 때 body 스크롤 잠금
  useEffect(() => {
    const anyModalOpen = isSettingsOpen || isTestDeleteOpen || isSimpleConfirmOpen || isCloseOpen;
    if (!anyModalOpen) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prev;
    };
  }, [isSettingsOpen, isTestDeleteOpen, isSimpleConfirmOpen, isCloseOpen]);

  // 프로젝트/테스트 메타 + 신청자 + AI 요약 + 중복 상태 로딩
  useEffect(() => {
    if (!projectId) return;

    setApplicants([]);
    setError('');
    setTestTitle('');
    setAiSummaryCount(0);
    setDuplicateErrorCount(0);
    setIsDedupReviewed(false);
    setIsTestCompleted(false);

    const load = async () => {
      try {
        startLoading('테스트 데이터를 불러오는 중...');

        if (!loaded || projects.length === 0) {
          await refreshProjects();
        }

        const title = getTitleById(Number(projectId));
        if (title) setProjectName(title);

        const announcements: AnnouncementDto[] = await getAnnouncementsByProject(
          Number(projectId),
        );
        const matched = testId
          ? announcements.find((a) => a.announcementId === Number(testId))
          : announcements[0];

        if (matched) {
          setTestTitle(matched.title);
          setIsTestCompleted(matched.announcementStatus === 'COMPLETED');
        }

        if (testId) {
          const [applicantData, summaryMap, duplicateStatus] = await Promise.all([
            fetchApplicants(testId),
            getAnnouncementSummaryAsMap(Number(testId)),
            getDuplicateStatus(Number(testId)),
          ]);

          setApplicants(applicantData);

          const groups = Object.values(summaryMap as AnnouncementAISummaryMap);

          const summaryCount = groups.filter((group) => (group.items?.length ?? 0) > 0).length;
          setAiSummaryCount(summaryCount);

          const duplicateCount = groups.filter((group) => (group.items?.length ?? 0) >= 2).length;
          setDuplicateErrorCount(duplicateCount);

          // GET /duplicate → true/false (true = 중복 검토 완료로 사용)
          setIsDedupReviewed(Boolean(duplicateStatus));
        }
      } catch (err: unknown) {
        const e = err as { response?: { data?: { message?: string } } };
        setError(e?.response?.data?.message ?? '데이터를 불러오지 못했습니다.');
      } finally {
        stopLoading();
      }
    };

    void load();
  }, [
    projectId,
    testId,
    loaded,
    projects,
    refreshProjects,
    getTitleById,
    startLoading,
    stopLoading,
  ]);

  const filteredApplicants = [...applicants]
    .filter((a) => a.nickName.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) =>
      sort === 'latest'
        ? new Date(b.testCompleteDate).getTime() - new Date(a.testCompleteDate).getTime()
        : new Date(a.testCompleteDate).getTime() - new Date(b.testCompleteDate).getTime(),
    );

  const columns = [
    {
      id: 'nickName',
      header: '유저 닉네임',
      render: (row: Applicant) => row.nickName,
    },
    {
      id: 'date',
      header: '테스트 완료일시',
      render: (row: Applicant) => {
        if (!row.testCompleteDate) return '-';
        const d = new Date(row.testCompleteDate);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const hh = String(d.getHours()).padStart(2, '0');
        const mi = String(d.getMinutes()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
      },
    },
    {
      id: 'errorCount',
      header: '에러 수',
      render: (row: Applicant) => (row.errorCount ? `${row.errorCount}개` : '-'),
    },
    {
      id: 'status',
      header: '상태',
      render: (row: Applicant) =>
        row.progressStep === 'COMPLETED' ? <DoneStateTag /> : <BeforeStateTag />,
    },
    {
      id: 'action',
      header: '',
      className: 'text-right',
      render: (row: Applicant) => {
        const isCompleted = row.progressStep === 'COMPLETED';
        return (
          <TextButton
            label="상세보기"
            variant={isCompleted ? 'primary' : 'white'}
            textSize="body"
            disabled={!isCompleted}
            className={
              isCompleted
                ? 'hover:opacity-90 active:opacity-80'
                : 'cursor-not-allowed opacity-50'
            }
            onClick={() => {
              if (!isCompleted || !projectId || !testId) return;
              navigate(
                PATH.devdashboard.testUserReport(
                  projectId,
                  String(testId),
                  String(row.reportId),
                ),
              );
            }}
          />
        );
      },
    },
  ];

  if (error) {
    return <div className="p-8 text-red-600">{error}</div>;
  }

  const canDeleteTest = testDeleteConfirmText.trim() === TEST_DELETE_CONFIRM_SENTENCE;

  // 요약이 하나라도 있는지
  const hasAISummary = aiSummaryCount > 0;
  // "중복 그룹"(items 길이 >= 2인 그룹)이 하나라도 있는지
  const hasDuplicateErrors = duplicateErrorCount > 0;

  // ① 중복이 있고 + 아직 검토 안 했으면 → 중복 검토 배너
  const shouldShowDedupBanner = hasDuplicateErrors && !isDedupReviewed;

  // ② 그 외에는 AI 요약 배너
  //   - 중복이 없으면(hasDuplicateErrors === false) 바로 AI 요약 배너
  //   - 중복이 있지만 이미 검토 완료라면(isDedupReviewed === true) AI 요약 배너
  const shouldShowAISummaryBanner = hasAISummary && (!hasDuplicateErrors || isDedupReviewed);

  const handleOpenSettings = () => {
    setIsSettingsOpen(true);
  };

  const handleCloseSettings = () => {
    if (isDeletingTest) return;
    setIsSettingsOpen(false);
  };

  const handleOpenTestDelete = () => {
    setTestDeleteError(null);
    setTestDeleteConfirmText('');
    setIsSettingsOpen(false);
    setIsTestDeleteOpen(true);
  };

  const handleCloseTestDelete = () => {
    if (isDeletingTest) return;
    setIsTestDeleteOpen(false);
  };

  const handleDeleteTest = async () => {
    if (!canDeleteTest || !testId || !projectId) return;
    try {
      setIsDeletingTest(true);
      setTestDeleteError(null);
      await deleteAnnouncement(Number(testId));
      setIsTestDeleteOpen(false);
      navigate(PATH.devdashboard.project(projectId));
    } catch (e) {
      const err = e as Error;
      setTestDeleteError(err.message ?? '테스트 삭제에 실패했습니다.');
    } finally {
      setIsDeletingTest(false);
    }
  };

  const handleOpenCloseModal = () => {
    setCloseError(null);
    setIsSettingsOpen(false);
    setIsCloseOpen(true);
  };

  const handleEditTest = () => {
    if (!projectId || !testId) return;
    navigate(`/devdashboard/${projectId}/tests/${testId}/edit`);
  };

  const handleGoAISummary = () => {
    if (!projectId || !testId) return;
    navigate(`/devdashboard/${projectId}/tests/${testId}/ai`);
  };

  const handleGoDeduplication = () => {
    if (!projectId || !testId) return;
    navigate(PATH.devdashboard.testErrorDeduplication(projectId, String(testId)));
  };

  return (
    <div className="min-h-screen w-full bg-[#F8F6F5]">
      <div className="mx-auto max-w-[1200px] px-[28px] py-8">
        <Breadcrumbs
          items={[
            { label: projectName || '프로젝트', to: PATH.devdashboard.project(projectId || '') },
            { label: testTitle || '테스트 상세' },
          ]}
        />

        <div className="mt-2 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-[12px]">
            <h1 className="text-[28px] font-bold leading-tight text-gray-900">
              {testTitle || '테스트 상세'}
            </h1>

            {isTestCompleted ? (
              <TextButton
                label={
                  <span className="inline-flex items-center gap-[6px]">
                    <BookmarkX className="h-4 w-4" />
                    <span className="text-body">삭제</span>
                  </span>
                }
                variant="white"
                onClick={handleOpenTestDelete}
                className="hover:opacity-90 active:opacity-80"
              />
            ) : (
              <TextButton
                label={
                  <span className="inline-flex items-center gap-[6px]">
                    <Settings className="h-4 w-4" />
                    <span className="text-body">설정</span>
                  </span>
                }
                variant="white"
                onClick={handleOpenSettings}
                className="hover:opacity-90 active:opacity-80"
              />
            )}
          </div>
        </div>

        {shouldShowDedupBanner && (
          <div className="mb-6 rounded-[10px] border border-gray-300 bg-white px-6 py-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <AlarmClock className="h-6 w-6 shrink-0 text-primary" />
                <p className="truncate text-body text-gray-900">
                  중복된 에러가 {duplicateErrorCount}개 있습니다. 검토를 완료해야 AI 리포트가
                  생성됩니다.
                </p>
              </div>
              <TextButton
                label="검토하러 가기"
                variant="white"
                textSize="body"
                className="px-4 py-2"
                onClick={handleGoDeduplication}
              />
            </div>
          </div>
        )}

        {shouldShowAISummaryBanner && (
          <div className="mb-6 rounded-[10px] border border-gray-300 bg-white px-6 py-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <AlarmClock className="h-6 w-6 shrink-0 text-primary" />
                <p className="truncate text-body text-gray-900">
                  AI가 요약한 테스트 리포트가 도착했습니다.
                </p>
              </div>
              <TextButton
                label="보러가기"
                variant="white"
                textSize="body"
                className="px-4 py-2"
                onClick={handleGoAISummary}
              />
            </div>
          </div>
        )}

        <div className="mb-6 flex items-center justify-between">
          <SearchBar value={search} onChange={setSearch} placeholder="유저 닉네임을 검색..." />
          <FilterBar
            configs={[
              {
                id: 'sort',
                type: 'sort',
                items: [
                  { label: '최신순', value: 'latest' },
                  { label: '오래된순', value: 'oldest' },
                ],
                defaultValue: 'latest',
              },
            ]}
            onChange={(s) => setSort(s.sort as 'latest' | 'oldest')}
          />
        </div>

        <ListTable
          data={filteredApplicants}
          columns={columns}
          rowKey={(r) => r.reportId}
          className="shadow-sm"
        />
      </div>

      <TestSettingModal
        open={isSettingsOpen}
        onCloseModal={handleCloseSettings}
        onClickDelete={handleOpenTestDelete}
        onClickClose={handleOpenCloseModal}
        onClickEdit={handleEditTest}
      />

      <TestDeleteModal
        open={isTestDeleteOpen}
        onClose={handleCloseTestDelete}
        onDelete={() => {
          setIsTestDeleteOpen(false);
          setIsSimpleConfirmOpen(true);
        }}
        deleting={isDeletingTest}
        errorMessage={testDeleteError}
        testTitle={testTitle || '테스트'}
        reportCount={applicants.length}
        isCounting={false}
        confirmSentence={TEST_DELETE_CONFIRM_SENTENCE}
        confirmText={testDeleteConfirmText}
        onChangeConfirmText={setTestDeleteConfirmText}
        canDelete={canDeleteTest}
      />

      <DeleteConfirmModal
        open={isSimpleConfirmOpen}
        onClose={() => setIsSimpleConfirmOpen(false)}
        submitting={isDeletingTest}
        errorMessage={testDeleteError}
        titleText="진짜 삭제하시겠습니까?"
        onConfirm={async () => {
          await handleDeleteTest();
          setIsSimpleConfirmOpen(false);
        }}
      />

      <AnnouncementCloseModal
        open={isCloseOpen}
        announcementTitle={testTitle || '테스트'}
        onClose={() => {
          if (isClosing) return;
          setIsCloseOpen(false);
          setCloseError(null);
        }}
        submitting={isClosing}
        errorMessage={closeError}
        onConfirm={async () => {
          if (!testId) return;
          setIsClosing(true);
          setCloseError(null);
          try {
            await closeAnnouncement(Number(testId));
            setIsTestCompleted(true);
            setIsCloseOpen(false);
            toast('공고가 마감되었습니다.');
          } catch (e) {
            const err = e as Error;
            setCloseError(err.message || '공고 마감에 실패했습니다.');
          } finally {
            setIsClosing(false);
          }
        }}
      />
    </div>
  );
}
