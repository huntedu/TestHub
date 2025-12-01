// src/pages/devdashboard/DevTestAISummaryPage.tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom'; 
import { ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import TextButton from '@/components/common/TextButton';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { PATH } from '@/app/path';
import { useProjectStore } from '@/store/useProjectStore';
import {
  getAnnouncementSummaryAsMap,
  getErrorDetail,
  getAnnouncementsByProject,
  getDuplicateStatus,
} from '@/api/announcement';
import type {
  ErrorDetail,
  AnnouncementAISummaryMap,
  AnnouncementDto,
  ErrorSeverity
} from '@/api/announcement/types';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { JiraIssueCreateModal } from '@/components/devdashboard/JiraIssueCreateModal';

const JiraIcon = new URL('../../../assets/JiraIcon.png', import.meta.url).href;

type JiraStatus = 'NONE' | 'CREATED' | 'PROGRESS' | 'DONE';

type ErrorItem = {
  errorId: number;
  nickName: string;
  index: number;
  jiraStatus: JiraStatus;
  errorSeverity: ErrorSeverity;
};

type ErrorGroup = {
  summaryId: number;
  title: string;
  items: ErrorItem[];
};

const statusLabel = (s?: string) => {
  switch ((s || '').toUpperCase()) {
    case 'CREATED':
      return 'Created';
    case 'PROGRESS':
      return 'In Progress';
    case 'DONE':
      return 'Done';
    default:
      return 'None';
  }
};

const statusClasses = (s?: string) => {
  switch ((s || '').toUpperCase()) {
    case 'CREATED':
      return 'border-blue-600 text-blue-600 bg-blue-50';
    case 'PROGRESS':
      return 'border-amber-500 text-amber-600 bg-amber-50';
    case 'DONE':
      return 'border-green-600 text-green-700 bg-green-50';
    default:
      return 'border-gray-300 text-gray-700 bg-gray-50';
  }
};

const severityLabelMap: Record<ErrorSeverity, string> = {
  CRITICAL: '치명적',
  HIGH: '높음',
  MEDIUM: '중간',
  LOW: '낮음',
  LOWEST: '최하',
};

const severityClassMap: Record<ErrorSeverity, string> = {
  CRITICAL: 'text-red-600 border-red-600 bg-red-50',
  HIGH: 'text-orange-500 border-orange-500 bg-orange-50',
  MEDIUM: 'text-yellow-500 border-yellow-500 bg-yellow-50',
  LOW: 'text-green-600 border-green-600 bg-green-50',
  LOWEST: 'text-gray-500 border-gray-400 bg-gray-50',
};

const severityOrderMap: Record<ErrorSeverity, number> = {
  CRITICAL: 5,
  HIGH: 4,
  MEDIUM: 3,
  LOW: 2,
  LOWEST: 1,
};

const BASE_URL = import.meta.env.VITE_WAS_URL || '';

export default function DevTestAISummaryPage() {
  const { projectId, testId } = useParams<{ projectId: string; testId: string }>();
  const navigate = useNavigate();
  const location = useLocation(); 
  const [isJiraModalOpen, setIsJiraModalOpen] = useState(false);
  const [jiraModalProps, setJiraModalProps] = useState<{
    errorId: number;
    defaultDescription: string;
    status: JiraStatus;
  } | null>(null);

  const { items: projects, loaded, refreshProjects, getTitleById } = useProjectStore();

  const [projectName, setProjectName] = useState<string>('');
  const [testTitle, setTestTitle] = useState<string>('');

  const [groups, setGroups] = useState<ErrorGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 중복 검토 완료 여부 (검토 안 끝났으면 이 페이지 접근 제한)
  const [dedupReviewed, setDedupReviewed] = useState<boolean | null>(null);
  // 중복 그룹이 실제로 하나라도 있는지 여부
  const [hasDuplicateGroups, setHasDuplicateGroups] = useState<boolean | null>(null);

  const [expandedSummaryIds, setExpandedSummaryIds] = useState<Set<number>>(
    () => new Set<number>(),
  );
  const [activeIndexBySummary, setActiveIndexBySummary] = useState<Record<number, number>>({});
  const [errorDetails, setErrorDetails] = useState<Record<number, ErrorDetail | null>>({});
  const [loadingSummaryIds, setLoadingSummaryIds] = useState<Set<number>>(
    () => new Set<number>(),
  );

  useEffect(() => {
  const url = new URL(window.location.href)

  const isPopup =
    !!window.opener &&
    !window.opener.closed &&
    url.searchParams.get("jiraPopup") === "1"

  if (!isPopup) return

  // 부모창에 넘길 최종 URL: jiraPopup만 제거하고 나머지 파라미터(jiraIssueKey, jiraError 등)는 유지
  url.searchParams.delete("jiraPopup")
  const qs = url.searchParams.toString()
  const newUrl = `${url.pathname}${qs ? `?${qs}` : ""}${url.hash}`

  try {
    window.opener.location.href = newUrl
  } catch (e) {
    console.error("cannot access opener", e)
  }

  // 팝업 닫기
  window.close()
}, [])

  // 프로젝트 / 테스트 메타 + 중복 상태 로딩
  useEffect(() => {
    if (!projectId || !testId) return;

    const loadMeta = async () => {
      try {
        const needsProjectLoad = !loaded || projects.length === 0;

        const [, announcements, duplicateStatus] = await Promise.all([
          needsProjectLoad ? refreshProjects() : Promise.resolve(null),
          getAnnouncementsByProject(Number(projectId)),
          getDuplicateStatus(Number(testId)),
        ]);

        const title = getTitleById(Number(projectId));
        if (title) setProjectName(title);

        const matched = (announcements as AnnouncementDto[]).find(
          (a) => a.announcementId === Number(testId),
        );
        if (matched) setTestTitle(matched.title);

        // GET /duplicate → true/false (true = 중복 검토 완료로 사용)
        setDedupReviewed(Boolean(duplicateStatus));
      } catch {
        toast('프로젝트 또는 테스트 정보를 불러오지 못했습니다.');
        setDedupReviewed(null);
      }
    };

    void loadMeta();
  }, [projectId, testId, loaded, projects, refreshProjects, getTitleById]);

  useEffect(() => {
  const url = new URL(window.location.href);
  const isPopup =
    !!window.opener &&
    !window.opener.closed &&
    url.searchParams.get("jiraPopup") === "1";

  // 🔹 팝업에서는 토스트/URL 정리하지 않음 (부모창에서만 처리)
  if (isPopup) return;

  const params = new URLSearchParams(location.search);
  const jiraIssueKey = params.get('jiraIssueKey');
  const jiraError = params.get('jiraError');
  const jiraErrorCode = params.get('jiraErrorCode');

  if (!jiraIssueKey && !jiraError) return;

  if (jiraIssueKey) {
    toast.success(`Jira 이슈 생성 완료: ${jiraIssueKey}`);
  }

  if (jiraError) {
    const message = jiraErrorCode
      ? `[${jiraErrorCode}] ${jiraError}`
      : jiraError;
    toast.error(message);
  }

  params.delete('jiraIssueKey');
  params.delete('jiraError');
  params.delete('jiraErrorCode');

  const qs = params.toString();
  const newUrl = `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`;
  window.history.replaceState({}, '', newUrl);
}, [location.search]);
  // AI 요약 기반 그룹 로딩
  useEffect(() => {
    if (!testId) return;

    const load = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const map: AnnouncementAISummaryMap = await getAnnouncementSummaryAsMap(Number(testId));

        const nextGroups: ErrorGroup[] = Object.values(map).map((group) => {
          const items: ErrorItem[] = group.items
            .map((item) => ({
              errorId: item.errorId,
              nickName: item.nickName,
              index: item.index,
              jiraStatus: item.status ?? 'NONE',
              errorSeverity: item.errorSeverity,
            }))
            .sort((a, b) => {
              // 1순위: 에러 심각도 (CRITICAL > HIGH > ...)
              const orderDiff =
                severityOrderMap[b.errorSeverity] - severityOrderMap[a.errorSeverity];

              if (orderDiff !== 0) return orderDiff;

              // 2순위(동일 심각도일 때): 기존 index 오름차순
              return a.index - b.index;
            });

          return {
            summaryId: group.summaryId,
            title: group.title,
            items,
          };
        });

        nextGroups.sort((a, b) => b.items.length - a.items.length);
        
        // 중복 그룹 존재 여부 계산
        const hasDup = nextGroups.some((g) => g.items.length >= 2);
        setHasDuplicateGroups(hasDup);

        setGroups(nextGroups);
      } catch (err) {
        const e = err as Error;
        setErrorMsg(e.message ?? 'AI 테스트 요약을 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [testId]);

  const isSummaryExpanded = (summaryId: number) => expandedSummaryIds.has(summaryId);
  const isSummaryLoading = (summaryId: number) => loadingSummaryIds.has(summaryId);

  const getActiveIndex = (summaryId: number, total: number) => {
    const current = activeIndexBySummary[summaryId] ?? 0;
    if (total <= 0) return 0;
    if (current < 0) return 0;
    if (current >= total) return total - 1;
    return current;
  };

  const setActiveIndex = (summaryId: number, index: number) => {
    setActiveIndexBySummary((prev) => ({
      ...prev,
      [summaryId]: index,
    }));
  };

  const handlePrev = (summaryId: number, total: number) => {
    if (total <= 1) return;
    setActiveIndexBySummary((prev) => {
      const current = prev[summaryId] ?? 0;
      const next = Math.max(0, current - 1);
      return { ...prev, [summaryId]: next };
    });
  };

  const handleNext = (summaryId: number, total: number) => {
    if (total <= 1) return;
    setActiveIndexBySummary((prev) => {
      const current = prev[summaryId] ?? 0;
      const next = Math.min(total - 1, current + 1);
      return { ...prev, [summaryId]: next };
    });
  };

  const loadGroupErrorDetails = async (summaryId: number, group: ErrorGroup) => {
    const idsToLoad = group.items
      .map((item) => item.errorId)
      .filter((errorId) => !errorDetails[errorId]);

    if (idsToLoad.length === 0) return;

    setLoadingSummaryIds((prev) => {
      const next = new Set(prev);
      next.add(summaryId);
      return next;
    });

    try {
      const results = await Promise.all(
        idsToLoad.map(async (errorId) => {
          try {
            const detail = await getErrorDetail(errorId);
            return { errorId, detail };
          } catch {
            return {
              errorId,
              detail: {
                imageUrl: '',
                videoUrl: '',
                comment: '에러 상세를 불러오지 못했습니다.',
              } as ErrorDetail,
            };
          }
        }),
      );

      setErrorDetails((prev) => {
        const next = { ...prev };
        results.forEach(({ errorId, detail }) => {
          next[errorId] = detail;
        });
        return next;
      });
    } catch {
      toast('에러 상세를 불러오는 중 문제가 발생했습니다.');
    } finally {
      setLoadingSummaryIds((prev) => {
        const next = new Set(prev);
        next.delete(summaryId);
        return next;
      });
    }
  };

  const handleToggleSummary = (summaryId: number, group: ErrorGroup) => {
    setExpandedSummaryIds((prev) => {
      const next = new Set(prev);
      const willExpand = !next.has(summaryId);

      if (willExpand) {
        next.add(summaryId);
        setActiveIndex(summaryId, 0);
        void loadGroupErrorDetails(summaryId, group);
      } else {
        next.delete(summaryId);
      }

      return next;
    });
  };

  const handleOpenJiraModal = (
      errorItem: ErrorItem,
      detail: ErrorDetail | null,
    ) => {
      const defaultDescription = detail?.comment || '';
      setJiraModalProps({
        errorId: errorItem.errorId,
        defaultDescription,
        status: errorItem.jiraStatus,
      });
      setIsJiraModalOpen(true);
    };

  const handleJiraCreated = (key: string) => {
    toast.success(`Jira 이슈 생성 완료: ${key}`);

    if (jiraModalProps) {
      const targetErrorId = jiraModalProps.errorId;

      setGroups((prev) =>
        prev.map((g) => ({
          ...g,
          items: g.items.map((item) =>
            item.errorId === targetErrorId
              ? { ...item, jiraStatus: 'CREATED' as JiraStatus }
              : item,
          ),
        })),
      );
    }

    setIsJiraModalOpen(false);
    setJiraModalProps(null);
  };

  const handleCloseJiraModal = () => {
    setIsJiraModalOpen(false);
    setJiraModalProps(null);
  };

  const shouldBlockForDedup = dedupReviewed === false && hasDuplicateGroups === true;

  if (shouldBlockForDedup) {
    return (
      <div className="min-h-screen w-full bg-[#F8F6F5]">
        <div className="mx-auto max-w-[1200px] px-[28px] py-8">
          <Breadcrumbs
            items={[
              {
                label: projectName || '프로젝트',
                to: PATH.devdashboard.project(projectId || ''),
              },
              {
                label: testTitle || '테스트 상세',
                to: `/devdashboard/${projectId}/tests/${testId}`,
              },
              { label: 'AI 테스트 요약' },
            ]}
          />
          <div className="mt-10 rounded-[10px] border border-gray-300 bg-white p-8 text-center">
            <p className="mb-4 text-body text-gray-800">
              중복 에러 검토가 완료된 후에 AI 요약 리포트를 확인할 수 있습니다.
            </p>
            <TextButton
              label="중복 검토하러 가기"
              variant="primary"
              textSize="body"
              className="px-4 py-2"
              onClick={() => {
                if (!projectId || !testId) return;
                navigate(PATH.devdashboard.testErrorDeduplication(projectId, testId));
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  if (loading && groups.length === 0) {
    return (
      <div className="min-h-screen w-full bg-[#F8F6F5]">
        <div className="mx-auto mt-2 max-w-[1200px] px-[28px] py-8">
          <div className="mt-10 text-center text-gray-700">
            AI 테스트 요약을 불러오는 중...
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg && groups.length === 0) {
    return (
      <div className="min-h-screen w-full bg-[#F8F6F5]">
        <div className="mx-auto mt-2 max-w-[1200px] px-[28px] py-8">
          <div className="mt-10 text-center text-red-600">{errorMsg}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F8F6F5]">
      <div className="mx-auto max-w-[1200px] px-[28px] py-8">
        <Breadcrumbs
          items={[
            {
              label: projectName || '프로젝트',
              to: PATH.devdashboard.project(projectId || ''),
            },
            {
              label: testTitle || '테스트 상세',
              to: `/devdashboard/${projectId}/tests/${testId}`,
            },
            { label: 'AI 테스트 요약' },
          ]}
        />

        <div className="mt-2 mb-6 flex items-center justify-between gap-4">
          <h1 className="text-[28px] font-bold leading-tight text-gray-900">AI 테스트 요약</h1>
        </div>

        <div className="mb-6 rounded-[10px] border border-gray-300 bg-white p-6">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 shrink-0 text-primary" />
            <p className="text-body text-gray-900">
              AI가 테스트의 모든 에러를 카테고리별로 분류했습니다. 각 카테고리를 열어 에러를 확인하고, 지라 연동까지 한번에 진행해보세요!
            </p>
          </div>
        </div>

        {groups.length === 0 ? (
          <div className="mt-10 text-center text-gray-600">
            제공된 AI 테스트 요약이 없습니다.
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            {groups.map((group) => {
              const expanded = isSummaryExpanded(group.summaryId);
              const total = group.items.length;
              const activeIndex = getActiveIndex(group.summaryId, total);
              const activeItem = total > 0 ? group.items[activeIndex] : null;
              const detail = activeItem ? errorDetails[activeItem.errorId] : null;

              const videoSrc =
                detail && detail.videoUrl ? `${BASE_URL}${detail.videoUrl}` : '';
              const posterSrc =
                detail && detail.imageUrl ? `${BASE_URL}${detail.imageUrl}` : '';

              return (
                <section
                  key={group.summaryId}
                  className="mb-3 rounded-[10px] border border-gray-300 bg-white"
                >
                  <button
                    type="button"
                    className="flex w-full items-center justify-between px-5 py-4"
                    onClick={() => handleToggleSummary(group.summaryId, group)}
                  >
                    <div className="flex flex-col items-start gap-1 text-left">
                      <h2 className="text-body font-semibold text-gray-900">
                        {group.title} ({group.items.length}개)
                      </h2>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 text-caption text-gray-700">
                        <span>{expanded ? '접기' : '열기'}</span>
                        {expanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </div>
                  </button>

                  {expanded && (
                    <div className="border-t border-gray-200 bg-[#FDF7F4] px-8 py-5">
                      {isSummaryLoading(group.summaryId) && total > 0 && !detail ? (
                        <div className="py-10 text-center text-caption text-gray-600">
                          에러 상세를 불러오는 중...
                        </div>
                      ) : total === 0 ? (
                        <div className="py-10 text-center text-caption text-gray-600">
                          이 요약에 포함된 에러가 없습니다.
                        </div>
                      ) : !activeItem ? (
                        <div className="py-10 text-center text-caption text-gray-600">
                          에러 정보를 불러오지 못했습니다.
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-3">
                            {/* ✅ 왼쪽: 심각도 뱃지 + 닉네임/번호 */}
                            <div className="flex items-center gap-2">
                              <div
                                className={`rounded-full border px-3 py-1 text-[13px] font-medium ${
                                  severityClassMap[activeItem.errorSeverity]
                                }`}
                              >
                                {severityLabelMap[activeItem.errorSeverity]}
                              </div>
                              <span className="text-body text-gray-900">
                                {activeItem.nickName} / {activeItem.index + 1}
                                번 에러
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                              {/* ✅ 에러별 Jira 상태 뱃지 */}
                              <div
                                className={`rounded-full border px-3 py-1 text-[13px] font-medium ${statusClasses(
                                  activeItem.jiraStatus,
                                )}`}
                                title={`Jira 상태: ${statusLabel(activeItem.jiraStatus)}`}
                              >
                                {statusLabel(activeItem.jiraStatus)}
                              </div>

                              {/* ✅ 에러별 Jira 이슈 생성 버튼 */}
                              <Button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenJiraModal(activeItem, detail);
                                }}
                                disabled={activeItem.jiraStatus !== 'NONE'}
                                variant="outline"
                                className="h-[32px] rounded-md border border-blue-600 px-3 text-[13px] font-medium text-blue-600 hover:bg-blue-50"
                              >
                                <img src={JiraIcon} alt="Jira" className="mr-1 h-5 w-5" />
                                이슈 생성
                              </Button>

                              <div className="rounded-full border border-[#E4601E] px-3 py-1 text-[13px] text-[#E4601E]">
                                {activeIndex + 1} / {total}
                              </div>
                              <div className="flex items-center gap-2">
                                <TextButton
                                  label="이전"
                                  variant="white"
                                  textSize="caption"
                                  className="px-3 py-1"
                                  disabled={activeIndex === 0}
                                  onClick={() => handlePrev(group.summaryId, total)}
                                />
                                <TextButton
                                  label="다음"
                                  variant="white"
                                  textSize="caption"
                                  className="px-3 py-1"
                                  disabled={activeIndex === total - 1}
                                  onClick={() => handleNext(group.summaryId, total)}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col gap-6 md:flex-row">
                            <div className="min-w-0 flex-1">
                              <div className="flex h-[300px] items-center justify-center overflow-hidden rounded-[10px] border border-gray-300 bg-gray-200">
                                {videoSrc ? (
                                  <video
                                    src={videoSrc}
                                    poster={posterSrc || undefined}
                                    controls
                                    preload="none"
                                    playsInline
                                    muted
                                    className="h-full w-full bg-black object-contain"
                                  />
                                ) : (
                                  <span className="text-sm text-gray-600">
                                    영상이 없습니다.
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="w-full shrink-0 md:w-[340px]">
                              <div className="h-[300px] rounded-[10px] border border-gray-300 bg-gray-50 p-3 text-[14px] leading-relaxed text-gray-700">
                                {detail?.comment || '에러 설명이 등록되지 않았습니다.'}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {jiraModalProps && (
          <JiraIssueCreateModal
            isOpen={isJiraModalOpen}
            onClose={handleCloseJiraModal}
            projectId={Number(projectId)}
            errorId={jiraModalProps.errorId}
            defaultDescription={jiraModalProps.defaultDescription}
            onCreated={handleJiraCreated}
          />
        )}
      </div>
    </div>
  );
}
