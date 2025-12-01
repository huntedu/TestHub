// src/pages/devdashboard/DevProjectDetailPage.tsx
import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PATH } from '@/app/path';
import { PlusCircle, Settings, BookmarkX, Calendar } from 'lucide-react';
import { SearchBar } from '@/components/common/SearchBar';
import { FilterBar, type FilterConfig } from '@/components/common/FilterBar';
import IconTextButton from '@/components/common/IconTextButton';
import TextButton from '@/components/common/TextButton';
import { DoneStateTag, InProgressStateTag } from '@/components/common/StateTag';
import StatCard from '@/components/devdashboard/StatCard';
import ListTable, { type ListTableColumn } from '@/components/common/ListTable';
import { useProjectStore } from '@/store/useProjectStore';
import { patchProject, deleteProject, getProjectOverview } from '@/api/project';
import {
  getAnnouncementsByProject,
  deleteAnnouncement,
  closeAnnouncement,
} from '@/api/announcement';
import ProjectSettingModal from '@/components/devdashboard/ProjectSettingModal';
import ProjectJiraSettingModal from '@/components/devdashboard/ProjectJiraSettingModal';
import ProjectDeleteModal from '@/components/devdashboard/ProjectDeleteModal';
import AnnouncementCloseModal from '@/components/devdashboard/AnnouncementCloseModal';
import DeleteConfirmModal from '@/components/common/DeleteConfirmModal';
import TestSettingModal from '@/components/devdashboard/TestSettingModal';
import TestDeleteModal from '@/components/devdashboard/TestDeleteModal';
import type { AnnouncementDto } from '@/api/announcement/types';
import type { ProjectOverviewDto } from '@/api/project/types';
import type { ApiError } from '@/api/client';

const PROJECT_DELETE_CONFIRM_SENTENCE =
  '복구가 불가능하며, 모든 테스트와 리포트도 삭제됨을 인지함';

const TEST_DELETE_CONFIRM_SENTENCE =
  '복구가 불가능하며, 모든 리포트도 삭제됨을 인지함';

type RowStatus = 'done' | 'in-progress';

type Row = {
  id: number;
  testId: number;
  title: string;
  testPeriod: string;
  testRemaining: string;
  reports: number;
  testStatus: RowStatus;
  announceStatus: RowStatus;
  isPostClosed: boolean;
};

function getTestRemainingLabel(end: Date, now: Date): string {
  if (Number.isNaN(end.getTime())) return '-';

  const diffMs = end.getTime() - now.getTime();

  if (diffMs <= 0) return '종료';

  const diffTotalSeconds = Math.floor(diffMs / 1000);
  const diffTotalMinutes = Math.floor(diffTotalSeconds / 60);
  const diffTotalHours = Math.floor(diffTotalMinutes / 60);
  const days = Math.floor(diffTotalHours / 24);
  const hours = diffTotalHours - days * 24;
  const minutes = diffTotalMinutes - diffTotalHours * 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}일`);
  if (hours > 0) parts.push(`${hours}시간`);
  if (minutes > 0) parts.push(`${minutes}분`);

  if (parts.length === 0) return '1분 이내';
  return parts.join(' ');
}

export default function DevProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { items, status, loadProjects, refreshProjects } = useProjectStore();
  const JiraIcon = new URL('../../../assets/JiraIcon.png', import.meta.url).href;

  useEffect(() => {
    if (items.length === 0) void loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const numericProjectId = Number(projectId);
  const isValidProjectId = Number.isFinite(numericProjectId);

  const projectTitle = useMemo(() => {
    if (!isValidProjectId) return 'Project';
    if (status !== 'success') return '불러오는 중...';
    const project = items.find((it) => it.id === numericProjectId);
    return project?.title ?? `Project ${numericProjectId}`;
  }, [isValidProjectId, numericProjectId, status, items]);

  useEffect(() => {
    if (projectId == null) return;
    if (!isValidProjectId) navigate(PATH.devdashboard.home, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, isValidProjectId]);

  const [announcements, setAnnouncements] = useState<AnnouncementDto[]>([]);
  const [projectOverview, setProjectOverview] = useState<ProjectOverviewDto | null>(null);
  const [isProjectDataLoading, setIsProjectDataLoading] = useState(false);
  const [projectDataError, setProjectDataError] = useState<string | null>(null);

  // 남은 시간 계산을 위한 현재 시각 (1분마다 갱신)
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const id = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);

    return () => {
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    async function fetchProjectData() {
      if (!isValidProjectId) return;
      setIsProjectDataLoading(true);
      setProjectDataError(null);
      try {
        const [announcementList, overview] = await Promise.all([
          getAnnouncementsByProject(numericProjectId),
          getProjectOverview(numericProjectId),
        ]);
        setAnnouncements(announcementList);
        setProjectOverview(overview);
      } catch (e) {
        const err = e as ApiError;
        setProjectDataError(err.message ?? '데이터를 불러오지 못했습니다.');
        setAnnouncements([]);
        setProjectOverview(null);
      } finally {
        setIsProjectDataLoading(false);
      }
    }
    void fetchProjectData();
  }, [numericProjectId, isValidProjectId]);

  // ===== 프로젝트 설정/삭제 모달 상태 =====
  const [isProjectSettingsModalOpen, setIsProjectSettingsModalOpen] = useState(false);
  const [isJiraSettingsModalOpen, setIsJiraSettingsModalOpen] = useState(false);

  const [isProjectDeleteModalOpen, setIsProjectDeleteModalOpen] = useState(false);
  const [isProjectDeleteConfirmModalOpen, setIsProjectDeleteConfirmModalOpen] =
    useState(false);

  const [projectEditTitle, setProjectEditTitle] = useState(projectTitle);
  const [isProjectEditing, setIsProjectEditing] = useState(false);
  const [projectEditError, setProjectEditError] = useState<string | null>(null);

  const [projectDeleteConfirmText, setProjectDeleteConfirmText] = useState('');
  const [isProjectDeleting, setIsProjectDeleting] = useState(false);
  const [projectDeleteError, setProjectDeleteError] = useState<string | null>(null);
  const [projectTestCount, setProjectTestCount] = useState<number | null>(null);
  const [projectReportCount, setProjectReportCount] = useState<number | null>(null);
  const [isProjectCounting, setIsProjectCounting] = useState(false);

  // ===== 테스트 설정/삭제/마감 모달 상태 =====
  const [isTestSettingModalOpen, setIsTestSettingModalOpen] = useState(false);
  const [selectedTestRow, setSelectedTestRow] = useState<Row | null>(null);

  const [isTestDeleteModalOpen, setIsTestDeleteModalOpen] = useState(false);
  const [isTestDeleteConfirmModalOpen, setIsTestDeleteConfirmModalOpen] =
    useState(false);
  const [testDeleteConfirmText, setTestDeleteConfirmText] = useState('');
  const [isTestDeleting, setIsTestDeleting] = useState(false);
  const [testDeleteError, setTestDeleteError] = useState<string | null>(null);

  const [isTestCloseModalOpen, setIsTestCloseModalOpen] = useState(false);
  const [testCloseTarget, setTestCloseTarget] =
    useState<{ testId: number; title: string } | null>(null);
  const [isTestClosing, setIsTestClosing] = useState(false);
  const [testCloseError, setTestCloseError] = useState<string | null>(null);

  const isAnyModalOpen =
    isProjectSettingsModalOpen ||
    isJiraSettingsModalOpen ||
    isProjectDeleteModalOpen ||
    isProjectDeleteConfirmModalOpen ||
    isTestSettingModalOpen ||
    isTestDeleteModalOpen ||
    isTestDeleteConfirmModalOpen ||
    isTestCloseModalOpen;

  useEffect(() => {
    if (isProjectSettingsModalOpen) {
      setProjectEditTitle(projectTitle);
      setProjectEditError(null);
    }
  }, [isProjectSettingsModalOpen, projectTitle]);

  // 프로젝트 삭제 모달에서 테스트/리포트 카운트 조회
  useEffect(() => {
    if (!isProjectDeleteModalOpen || !isValidProjectId) return;

    async function ensureProjectCounts() {
      setProjectDeleteError(null);
      if (announcements.length === 0) {
        setIsProjectCounting(true);
        try {
          const list = await getAnnouncementsByProject(numericProjectId);
          setProjectTestCount(list.length);
          setProjectReportCount(
            list.reduce((acc, announcement) => acc + (announcement.reportCount ?? 0), 0),
          );
        } catch (e) {
          const err = e as ApiError;
          setProjectDeleteError(err.message ?? '카운트 조회 실패');
          setProjectTestCount(0);
          setProjectReportCount(0);
        } finally {
          setIsProjectCounting(false);
        }
      } else {
        setProjectTestCount(announcements.length);
        setProjectReportCount(
          announcements.reduce(
            (acc, announcement) => acc + (announcement.reportCount ?? 0),
            0,
          ),
        );
      }
    }

    void ensureProjectCounts();
  }, [isProjectDeleteModalOpen, isValidProjectId, numericProjectId, announcements]);

  const totalTests = projectOverview?.totalAnnounceCount ?? 0;
  const totalReports = projectOverview?.totalUserReportCount ?? 0;
  const completionRate =
    projectOverview?.testCompletePercent != null
      ? Math.floor(projectOverview.testCompletePercent)
      : 0;

  const rows: Row[] = useMemo(() => {
    return announcements.map((announcement, index): Row => {
      const start = new Date(announcement.testStartDate);
      const end = new Date(announcement.testEndDate);
      const period =
        `${start.getFullYear()}.${String(start.getMonth() + 1).padStart(2, '0')}.${String(
          start.getDate(),
        ).padStart(2, '0')} ` +
        `${String(start.getHours()).padStart(2, '0')}:${String(
          start.getMinutes(),
        ).padStart(2, '0')} - ` +
        `${end.getFullYear()}.${String(end.getMonth() + 1).padStart(2, '0')}.${String(
          end.getDate(),
        ).padStart(2, '0')} ` +
        `${String(end.getHours()).padStart(2, '0')}:${String(
          end.getMinutes(),
        ).padStart(2, '0')}`;

      const testStatus: RowStatus =
        announcement.testAnnounceState === 'COMPLETED' ? 'done' : 'in-progress';

      const announceStatus: RowStatus =
        announcement.announcementStatus === 'COMPLETED' ? 'done' : 'in-progress';

      const testRemaining = getTestRemainingLabel(end, now);

      return {
        id: index + 1,
        testId: announcement.announcementId,
        title: announcement.title,
        testPeriod: period,
        testRemaining,
        reports: announcement.reportCount ?? 0,
        testStatus,
        announceStatus,
        isPostClosed: announceStatus === 'done',
      };
    });
  }, [announcements, now]);

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({
    status: 'all',
    sort: 'newest',
  });

  const filterConfigs: FilterConfig[] = useMemo(
    () => [
      {
        id: 'status',
        type: 'select',
        defaultValue: 'all',
        items: [
          { label: '전체', value: 'all' },
          { label: '완료', value: 'done' },
          { label: '진행 중', value: 'in-progress' },
        ],
      },
      {
        id: 'sort',
        type: 'sort',
        defaultValue: 'newest',
        items: [
          { label: '최신순', value: 'newest' },
          { label: '오래된순', value: 'oldest' },
        ],
      },
    ],
    [],
  );

  const filteredRows = useMemo(() => {
    let list = [...rows];
    if (filters.status !== 'all') {
      list = list.filter(
        (row) => row.testStatus === (filters.status as RowStatus),
      );
    }
    if (query.trim()) {
      const lowerQuery = query.trim().toLowerCase();
      list = list.filter((row) => row.title.toLowerCase().includes(lowerQuery));
    }
    list.sort((a, b) => (filters.sort === 'newest' ? b.id - a.id : a.id - b.id));
    return list;
  }, [rows, filters, query]);

  const toTestEditPath = (pid: number, tid: number) =>
    `/devdashboard/${pid}/tests/${tid}/edit`;
  const toTestDetailPath = (pid: number, tid: number) =>
    `/devdashboard/${pid}/tests/${tid}`;

  const navigateToTestEdit = (pid: number, tid: number) =>
    navigate(toTestEditPath(pid, tid));
  const navigateToTestDetail = (pid: number, tid: number) =>
    navigate(toTestDetailPath(pid, tid));

  // ===== 프로젝트 설정 모달 핸들러 =====
  const handleOpenProjectSettingsModal = () => setIsProjectSettingsModalOpen(true);

  const handleCloseProjectSettingsModal = () => {
    if (isProjectEditing) return;
    setIsProjectSettingsModalOpen(false);
  };

  const handleOpenJiraSettingsModal = () => setIsJiraSettingsModalOpen(true);

  const handleCloseJiraSettingsModal = () => {
    setIsJiraSettingsModalOpen(false);
  };

  // ===== 테스트 설정/삭제/마감 모달 핸들러 =====
  const handleOpenTestSettingModal = (row: Row) => {
    setSelectedTestRow(row);
    setIsTestSettingModalOpen(true);
  };

  const handleCloseTestSettingModal = () => {
    setIsTestSettingModalOpen(false);
  };

  const handleNavigateTestEditFromSetting = () => {
    if (!selectedTestRow || !isValidProjectId) return;
    navigateToTestEdit(numericProjectId, selectedTestRow.testId);
    setIsTestSettingModalOpen(false);
  };

  const handleOpenTestCloseModalFromSetting = () => {
    if (!selectedTestRow) return;
    setTestCloseError(null);
    setIsTestSettingModalOpen(false);
    setTestCloseTarget({ testId: selectedTestRow.testId, title: selectedTestRow.title });
    setIsTestCloseModalOpen(true);
  };

  const handleOpenTestDeleteModalFromSetting = () => {
    if (!selectedTestRow) return;
    setTestDeleteError(null);
    setTestDeleteConfirmText('');
    setIsTestSettingModalOpen(false);
    setIsTestDeleteModalOpen(true);
  };

  const handleOpenTestDeleteModalFromRow = (row: Row) => {
    setSelectedTestRow(row);
    setTestDeleteError(null);
    setTestDeleteConfirmText('');
    setIsTestDeleteModalOpen(true);
  };

  const handleCloseTestDeleteModal = () => {
    if (isTestDeleting) return;
    setIsTestDeleteModalOpen(false);
  };

  const canDeleteTest = testDeleteConfirmText.trim() === TEST_DELETE_CONFIRM_SENTENCE;

  const handleConfirmTestDelete = async () => {
    if (!selectedTestRow || !canDeleteTest) return;
    try {
      setIsTestDeleting(true);
      setTestDeleteError(null);
      await deleteAnnouncement(selectedTestRow.testId);
      setIsTestDeleteModalOpen(false);
      await reloadProjectData();
    } catch (e) {
      const err = e as Error;
      setTestDeleteError(err.message ?? '테스트 삭제에 실패했습니다.');
    } finally {
      setIsTestDeleting(false);
    }
  };

  // ===== 프로젝트 이름 수정 =====
  const handleSubmitProjectEdit = async () => {
    if (!isValidProjectId) return;
    const nextTitle = projectEditTitle.trim();
    if (!nextTitle) {
      setProjectEditError('프로젝트명을 입력하세요.');
      return;
    }
    setProjectEditError(null);
    setIsProjectEditing(true);
    try {
      await patchProject(numericProjectId, { title: nextTitle });
      await refreshProjects();
      setIsProjectSettingsModalOpen(false);
    } catch (e) {
      const err = e as ApiError;
      setProjectEditError(err.message ?? '수정에 실패했습니다.');
    } finally {
      setIsProjectEditing(false);
    }
  };

  // ===== 프로젝트 삭제 =====
  const handleOpenProjectDeleteModal = () => {
    setProjectDeleteConfirmText('');
    setProjectDeleteError(null);
    setIsProjectSettingsModalOpen(false);
    setIsJiraSettingsModalOpen(false);
    setIsProjectDeleteModalOpen(true);
  };

  const handleCloseProjectDeleteModal = () => {
    if (isProjectDeleting) return;
    setIsProjectDeleteModalOpen(false);
  };

  const canDeleteProject =
    projectDeleteConfirmText.trim() === PROJECT_DELETE_CONFIRM_SENTENCE;

  const handleConfirmProjectDelete = async () => {
    if (!isValidProjectId || !canDeleteProject) return;
    setIsProjectDeleting(true);
    setProjectDeleteError(null);
    try {
      await deleteProject(numericProjectId);
      await refreshProjects();
      navigate(PATH.devdashboard.home, { replace: true });
    } catch (e) {
      const err = e as ApiError;
      setProjectDeleteError(err.message ?? '삭제에 실패했습니다.');
    } finally {
      setIsProjectDeleting(false);
    }
  };

  // ===== 바디 스크롤 잠금 =====
  useEffect(() => {
    if (isAnyModalOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
    return;
  }, [isAnyModalOpen]);

  // ===== 공고(테스트) 마감 / 데이터 리로드 =====
  const reloadProjectData = async () => {
    if (!isValidProjectId) return;
    try {
      const [announcementList, overview] = await Promise.all([
        getAnnouncementsByProject(numericProjectId),
        getProjectOverview(numericProjectId),
      ]);
      setAnnouncements(announcementList);
      setProjectOverview(overview);
    } catch {
      // ignore
    }
  };

  const columns: Array<ListTableColumn<Row>> = [
    { id: 'title', header: '테스트 제목', render: (row) => row.title },
    {
      id: 'remaining',
      header: '테스트 남은 시간',
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="relative inline-flex items-center group">
            <Calendar
              className="h-5 w-5 text-gray-500 mb-[1px]"
              aria-label="테스트 기간 정보"
            />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-[6px] -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-black px-[8px] py-[4px] text-caption text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100">
              {row.testPeriod}
              <div className="absolute left-1/2 top-full h-[8px] w-[8px] -translate-x-1/2 rotate-45 bg-black" />
            </div>
          </div>
          <span>{row.testRemaining}</span>
        </div>
      ),
    },
    {
      id: 'reports',
      header: '리포트 수',
      className: 'w-[130px]',
      render: (row) => `${row.reports}개`,
    },
    {
      id: 'testStatus',
      header: '테스트 상태',
      className: 'w-[150px]',
      render: (row) =>
        row.testStatus === 'done' ? <DoneStateTag /> : <InProgressStateTag />,
    },
    {
      id: 'announceStatus',
      header: '공고 상태',
      className: 'w-[95px]',
      render: (row) =>
        row.announceStatus === 'done' ? '모집 완료' : '모집 중',
    },
    {
      id: 'actions',
      header: <span className="sr-only">actions</span>,
      className: 'w-[200px]',
      render: (row) => (
        <div className="flex items-center justify-end gap-[8px]">
          {row.isPostClosed ? (
            <TextButton
              label={
                <span className="inline-flex items-center gap-[6px]">
                  <BookmarkX className="h-4 w-4" />
                  테스트 삭제
                </span>
              }
              variant="white"
              textSize="body"
              className="hover:opacity-90 active:opacity-80"
              onClick={() => handleOpenTestDeleteModalFromRow(row)}
            />
          ) : (
            <TextButton
              label={
                <span className="inline-flex items-center gap-[6px]">
                  <Settings className="h-4 w-4" />
                  테스트 설정
                </span>
              }
              variant="white"
              textSize="body"
              className="hover:opacity-90 active:opacity-80"
              onClick={() => handleOpenTestSettingModal(row)}
            />
          )}
          <TextButton
            variant="primary"
            textSize="body"
            label="상세보기"
            className="hover:opacity-90 active:opacity-80"
            onClick={() => {
              if (!isValidProjectId) return;
              navigateToTestDetail(numericProjectId, row.testId);
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="h-screen w-full bg-[#F8F6F5] flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <main className="mx-auto max-w-[1200px] px-[28px] py-8">
          {/* 헤더 */}
          <div className="mb-[12px] flex items-center gap-[12px]">
            <h1 className="text-title text-gray-900">{projectTitle}</h1>
            <TextButton
              label={
                <span className="inline-flex items-center gap-[6px]">
                  <Settings className="h-5 w-5" />
                  프로젝트 설정
                </span>
              }
              variant="white"
              textSize="body"
              className="hover:opacity-90 active:opacity-80"
              onClick={handleOpenProjectSettingsModal}
            />

            <TextButton
              label={
                <span className="inline-flex items-center gap-[6px]">
                  <img src={JiraIcon} alt="Jira" className="h-5 w-5" />
                  <span className="text-body">지라 연동</span>
                </span>
              }
              variant="white"
              textSize="body"
              className="hover:opacity-90 active:opacity-80"
              onClick={handleOpenJiraSettingsModal}
            />
            <div className="ml-auto">
              <IconTextButton
                icon={<PlusCircle className="h-4 w-4" />}
                label="공고 등록"
                variant="primary"
                className="text-body hover:opacity-90 active:opacity-80"
                onClick={() => {
                  if (isValidProjectId)
                    navigate(PATH.devdashboard.testNew(String(numericProjectId)));
                }}
              />
            </div>
          </div>

          {/* 데이터 로딩/에러 */}
          {isProjectDataLoading && (
            <div className="mb-4 rounded-md bg-gray-50 p-3 text-body text-gray-700">
              불러오는 중...
            </div>
          )}
          {projectDataError && (
            <div className="mb-4 rounded-md bg-red-50 p-3 text-body text-primary">
              {projectDataError}
            </div>
          )}

          {/* 지표 */}
          <section className="mb-[32px] w-full">
            <div className="grid w-full grid-cols-3 gap-[16px]">
              <StatCard label="Total Tests" value={totalTests} sub="올린 공고(테스트) 수" />
              <StatCard
                label="Total Reports"
                value={totalReports}
                sub="유저가 제출한 총 리포트 수"
              />
              <StatCard
                label="Overall Completion Rate"
                value={`${completionRate}%`}
                sub="테스트 완료 비율"
              />
            </div>
          </section>

          {/* 검색 + 필터 */}
          <section className="mb-[16px] flex items-center gap-[12px]">
            <SearchBar
              value={query}
              onChange={setQuery}
              onSubmit={(value) => setQuery(value.trim())}
              placeholder="테스트 제목을 검색..."
              clearable
            />
            <div className="ml-auto">
              <FilterBar configs={filterConfigs} onChange={setFilters} />
            </div>
          </section>

          {/* 리스트 */}
          <ListTable<Row>
            data={filteredRows}
            columns={columns}
            rowKey={(row) => row.id}
            className="mt-[0px]"
          />
        </main>
      </div>

      {/* 프로젝트 설정 모달 */}
      <ProjectSettingModal
        open={isProjectSettingsModalOpen}
        title={projectEditTitle}
        onChangeTitle={setProjectEditTitle}
        onSubmit={handleSubmitProjectEdit}
        onClose={handleCloseProjectSettingsModal}
        onClickDelete={handleOpenProjectDeleteModal}
        submitting={isProjectEditing}
        errorMessage={projectEditError}
      />

      {/* 테스트 설정 모달 */}
      <TestSettingModal
        open={isTestSettingModalOpen}
        onCloseModal={handleCloseTestSettingModal}
        onClickDelete={handleOpenTestDeleteModalFromSetting}
        onClickClose={handleOpenTestCloseModalFromSetting}
        onClickEdit={handleNavigateTestEditFromSetting}
      />

      {/* 테스트 삭제 모달 */}
      <TestDeleteModal
        open={isTestDeleteModalOpen}
        onClose={handleCloseTestDeleteModal}
        onDelete={() => {
          setIsTestDeleteModalOpen(false);
          setIsTestDeleteConfirmModalOpen(true);
        }}
        deleting={isTestDeleting}
        errorMessage={testDeleteError}
        testTitle={selectedTestRow?.title ?? '테스트'}
        reportCount={selectedTestRow?.reports ?? 0}
        isCounting={false}
        confirmSentence={TEST_DELETE_CONFIRM_SENTENCE}
        confirmText={testDeleteConfirmText}
        onChangeConfirmText={setTestDeleteConfirmText}
        canDelete={canDeleteTest}
      />

      {/* 테스트 삭제 최종 확인 모달 */}
      <DeleteConfirmModal
        open={isTestDeleteConfirmModalOpen}
        onClose={() => setIsTestDeleteConfirmModalOpen(false)}
        submitting={isTestDeleting}
        errorMessage={testDeleteError}
        titleText="진짜 삭제하시겠습니까?"
        onConfirm={async () => {
          await handleConfirmTestDelete();
          setIsTestDeleteConfirmModalOpen(false);
        }}
      />

      {/* 프로젝트 삭제 모달 */}
      <ProjectDeleteModal
        open={isProjectDeleteModalOpen}
        onClose={handleCloseProjectDeleteModal}
        onDelete={() => {
          setIsProjectDeleteModalOpen(false);
          setIsProjectDeleteConfirmModalOpen(true);
        }}
        deleting={isProjectDeleting}
        errorMessage={projectDeleteError}
        projectTitle={projectTitle}
        testCount={projectTestCount}
        reportCount={projectReportCount}
        isCounting={isProjectCounting}
        confirmSentence={PROJECT_DELETE_CONFIRM_SENTENCE}
        confirmText={projectDeleteConfirmText}
        onChangeConfirmText={setProjectDeleteConfirmText}
        canDelete={canDeleteProject}
      />

      {/* 공고 마감 모달 */}
      <AnnouncementCloseModal
        open={isTestCloseModalOpen}
        announcementTitle={testCloseTarget?.title}
        onClose={() => {
          if (isTestClosing) return;
          setIsTestCloseModalOpen(false);
          setTestCloseError(null);
        }}
        submitting={isTestClosing}
        errorMessage={testCloseError}
        onConfirm={async () => {
          if (!testCloseTarget) return;
          setIsTestClosing(true);
          setTestCloseError(null);
          try {
            await closeAnnouncement(testCloseTarget.testId);
            await reloadProjectData();
            setIsTestCloseModalOpen(false);
          } catch (e) {
            const err = e as Error;
            setTestCloseError(err.message || '공고 마감에 실패했습니다.');
          } finally {
            setIsTestClosing(false);
          }
        }}
      />

      {/* 지라 설정 모달 */}
      <ProjectJiraSettingModal
        open={isJiraSettingsModalOpen}
        projectId={numericProjectId}
        onClose={handleCloseJiraSettingsModal}
      />

      {/* 프로젝트 삭제 최종 확인 모달 */}
      <DeleteConfirmModal
        open={isProjectDeleteConfirmModalOpen}
        onClose={() => setIsProjectDeleteConfirmModalOpen(false)}
        submitting={isProjectDeleting}
        errorMessage={projectDeleteError}
        titleText="진짜 삭제하시겠습니까?"
        onConfirm={async () => {
          await handleConfirmProjectDelete();
          setIsProjectDeleteConfirmModalOpen(false);
        }}
      />
    </div>
  );
}
