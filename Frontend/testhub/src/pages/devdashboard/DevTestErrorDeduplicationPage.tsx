// src/pages/devdashboard/DevTestErrorDeduplicationPage.tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import TextButton from '@/components/common/TextButton';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { PATH } from '@/app/path';
import { useProjectStore } from '@/store/useProjectStore';
import {
  getAnnouncementSummaryAsMap,
  getErrorDetail,
  deleteErrors,
  getAnnouncementsByProject,
  markDuplicateTrue,
} from '@/api/announcement';
import type {
  ErrorDetail,
  AnnouncementAISummaryMap,
  AnnouncementDto,
} from '@/api/announcement/types';
import { toast } from 'sonner';
import DeleteConfirmModal from '@/components/common/DeleteConfirmModal';

type ErrorItem = {
  errorId: number;
  nickName: string;
  index: number;
};

type ErrorGroup = {
  summaryId: number;
  title: string;
  items: ErrorItem[];
};

const BASE_URL = import.meta.env.VITE_WAS_URL || '';

export default function DevTestErrorDeduplicationPage() {
  const { projectId, testId } = useParams<{ projectId: string; testId: string }>();
  const navigate = useNavigate();

  const { items: projects, loaded, refreshProjects, getTitleById } = useProjectStore();

  const [projectName, setProjectName] = useState<string>('');
  const [testTitle, setTestTitle] = useState<string>('');

  const [groups, setGroups] = useState<ErrorGroup[]>([]);
  const [selectedErrorIds, setSelectedErrorIds] = useState<Set<number>>(new Set());
  const [expandedErrorIds, setExpandedErrorIds] = useState<Set<number>>(new Set());

  const [errorDetails, setErrorDetails] = useState<Record<number, ErrorDetail | null>>({});
  const [loadingErrorIds, setLoadingErrorIds] = useState<Set<number>>(new Set());

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [isReviewConfirmOpen, setIsReviewConfirmOpen] = useState(false);
  const [isReviewSubmitting, setIsReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // 프로젝트 / 테스트 메타 정보 로딩
  useEffect(() => {
    if (!projectId || !testId) return;

    const loadMeta = async () => {
      try {
        if (!loaded || projects.length === 0) {
          await refreshProjects();
        }

        const title = getTitleById(Number(projectId));
        if (title) setProjectName(title);

        const announcements: AnnouncementDto[] = await getAnnouncementsByProject(
          Number(projectId),
        );
        const matched = announcements.find(
          (a) => a.announcementId === Number(testId),
        );
        if (matched) setTestTitle(matched.title);
      } catch {
        /* 메타 정보 실패는 치명적이지 않으므로 무시 */
      }
    };

    void loadMeta();
  }, [projectId, testId, loaded, projects, refreshProjects, getTitleById]);

  // AI 요약 기반 그룹 로딩 (items가 2개 이상인 그룹만 표시)
  useEffect(() => {
    if (!testId) return;

    const load = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const map: AnnouncementAISummaryMap = await getAnnouncementSummaryAsMap(Number(testId));

        const nextGroups: ErrorGroup[] = Object.values(map).map((group) => ({
          summaryId: group.summaryId,
          title: group.title,
          items: group.items.map((item) => ({
            errorId: item.errorId,
            nickName: item.nickName,
            index: item.index,
          })),
        }));

        const onlyDuplicated = nextGroups.filter((g) => (g.items?.length ?? 0) >= 2);
        setGroups(onlyDuplicated);
      } catch (err) {
        const e = err as Error;
        setErrorMsg(e.message ?? '에러 요약을 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [testId]);

  const isSelected = (errorId: number) => selectedErrorIds.has(errorId);
  const isExpanded = (errorId: number) => expandedErrorIds.has(errorId);
  const isDetailLoading = (errorId: number) => loadingErrorIds.has(errorId);

  const handleToggleSelect = (errorId: number) => {
    setSelectedErrorIds((prev) => {
      const next = new Set(prev);
      if (next.has(errorId)) next.delete(errorId);
      else next.add(errorId);
      return next;
    });
  };

  const loadErrorDetail = async (errorId: number) => {
    setLoadingErrorIds((prev) => {
      if (prev.has(errorId)) return prev;
      const next = new Set(prev);
      next.add(errorId);
      return next;
    });

    try {
      const detail = await getErrorDetail(errorId);
      setErrorDetails((prev) => ({ ...prev, [errorId]: detail }));
    } catch {
      setErrorDetails((prev) => ({
        ...prev,
        [errorId]: { imageUrl: '', videoUrl: '', comment: '에러 상세를 불러오지 못했습니다.' },
      }));
    } finally {
      setLoadingErrorIds((prev) => {
        const next = new Set(prev);
        next.delete(errorId);
        return next;
      });
    }
  };

  const handleToggleExpand = (errorId: number) => {
    setExpandedErrorIds((prev) => {
      const next = new Set(prev);
      const willExpand = !next.has(errorId);

      if (willExpand && !errorDetails[errorId]) {
        void loadErrorDetail(errorId);
      }

      if (next.has(errorId)) next.delete(errorId);
      else next.add(errorId);
      return next;
    });
  };

  const handleDeleteSelected = () => {
    if (selectedErrorIds.size === 0) {
      toast('선택된 항목이 없습니다.');
      return;
    }
    setDeleteError(null);
    setIsDeleteConfirmOpen(true);
  };

  const confirmDeleteSelected = async () => {
    const ids = Array.from(selectedErrorIds);
    try {
      setIsDeleting(true);
      setDeleteError(null);

      await deleteErrors(ids);

      setGroups((prev) =>
        prev
          .map((group) => ({
            ...group,
            items: group.items.filter((item) => !ids.includes(item.errorId)),
          }))
          .filter((group) => (group.items?.length ?? 0) >= 2),
      );

      setSelectedErrorIds(new Set());
      setExpandedErrorIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.delete(id));
        return next;
      });

      toast(`선택한 ${ids.length}개의 에러를 삭제했습니다.`);
      setIsDeleteConfirmOpen(false);
    } catch (err) {
      const e = err as Error;
      setDeleteError(e.message ?? '에러 삭제 중 오류가 발생했습니다.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenReviewConfirm = () => {
    setReviewError(null);
    setIsReviewConfirmOpen(true);
  };

  const handleConfirmReviewDone = async () => {
    if (!testId) return;
    try {
      setIsReviewSubmitting(true);
      setReviewError(null);

      // PATCH /api/auth/announcement/{announcementId}/duplicate
      await markDuplicateTrue(Number(testId));

      toast('중복 에러 검토가 완료되었습니다. 이제 AI 리포트를 확인할 수 있습니다.');
      setIsReviewConfirmOpen(false);

      if (projectId) {
        navigate(PATH.devdashboard.testDetail(projectId, testId));
      }
    } catch (err) {
      const e = err as Error;
      setReviewError(e.message ?? '검토 완료 처리 중 오류가 발생했습니다.');
    } finally {
      setIsReviewSubmitting(false);
    }
  };

  if (loading && groups.length === 0) {
    return (
      <div className="min-h-screen w-full bg-[#F8F6F5]">
        <div className="mx-auto max-w-[1200px] px-[28px] py-8">
          <div className="mt-10 text-center text-gray-700">에러 요약을 불러오는 중...</div>
        </div>
      </div>
    );
  }

  if (errorMsg && groups.length === 0) {
    return (
      <div className="min-h-screen w-full bg-[#F8F6F5]">
        <div className="mx-auto max-w-[1200px] px-[28px] py-8">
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
            { label: 'AI 중복 탐지' },
          ]}
        />

        <div className="mt-2 mb-6">
          <h1 className="text-[28px] font-bold leading-tight text-gray-900">
            AI 중복 탐지
          </h1>
        </div>

        <div className="mb-6 rounded-[10px] border border-gray-300 bg-white p-6">
          <div className="flex items-center justify-between gap-4">
            {/* 왼쪽: 아이콘 + 안내 문구(2줄) */}
            <div className="flex min-w-0 items-center gap-3">
              <AlertTriangle className="h-6 w-6 shrink-0 text-primary" />
              <div className="space-y-1 text-body text-gray-900">
                <p>
                  AI가 중복 의심 에러를 분류했습니다. 실제 중복되는 항목만 골라 하나만 남기고 삭제해주세요.
                </p>
                <p>
                  정리 후 <span className="font-semibold">"검토 완료"</span>를 눌러 중복 제거를 마치면, 바로 AI 요약 리포트를 만나보실 수 있습니다.
                </p>
              </div>
            </div>

            {/* 오른쪽: 선택 항목 삭제 + 검토 완료 버튼 */}
            <div className="flex items-center gap-3 shrink-0">
              <TextButton
                label="선택 항목 삭제"
                variant="white"
                textSize="body"
                className="px-4 py-2"
                onClick={handleDeleteSelected}
              />
              <TextButton
                label="검토 완료"
                variant="primary"
                textSize="body"
                className="px-4 py-2"
                onClick={handleOpenReviewConfirm}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-8">
          {groups.map((group, groupIndex) => (
            <section key={group.summaryId} className="space-y-3">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="ml-1 text-body font-semibold text-gray-900">{group.title}</h2>
              </div>

              <div className="space-y-2">
                {group.items.map((item) => {
                  const detail = errorDetails[item.errorId] ?? null;
                  const selected = isSelected(item.errorId);
                  const expanded = isExpanded(item.errorId);
                  const detailLoading = isDetailLoading(item.errorId);

                  const videoSrc =
                    detail && detail.videoUrl ? `${BASE_URL}${detail.videoUrl}` : '';
                  const posterSrc =
                    detail && detail.imageUrl ? `${BASE_URL}${detail.imageUrl}` : '';

                  return (
                    <div
                      key={item.errorId}
                      className="overflow-hidden rounded-[5px] border border-[#F4E4DC] bg-[#FFF7F2]"
                    >
                      <div className="flex items-center justify-between p-4">
                        <div className="flex flex-1 items-center gap-3">
                          <input
                            type="checkbox"
                            aria-label={`${item.nickName} / ${item.index + 1}번 에러 선택`}
                            className="h-4 w-4 cursor-pointer accent-[#F4511E]"
                            checked={selected}
                            onChange={() => handleToggleSelect(item.errorId)}
                          />
                          <span className="select-none text-body text-gray-900">
                            {item.nickName} / {item.index + 1}
                            번 에러
                          </span>
                        </div>

                        <button
                          type="button"
                          className="ml-4 flex cursor-pointer items-center gap-1 text-caption text-gray-700"
                          onClick={() => handleToggleExpand(item.errorId)}
                        >
                          <span>{expanded ? '접기' : '열기'}</span>
                          {expanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      {expanded && (
                        <div className="border-t border-[#F4E4DC] bg-[#FDF7F4] px-6 py-5">
                          {detailLoading && !detail ? (
                            <div className="py-10 text-center text-caption text-gray-600">
                              에러 상세를 불러오는 중...
                            </div>
                          ) : (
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
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {groupIndex !== groups.length - 1 && (
                <hr className="mt-5 border-t border-gray-300" />
              )}
            </section>
          ))}
        </div>
      </div>

      <DeleteConfirmModal
        open={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        submitting={isDeleting}
        errorMessage={deleteError}
        titleText="선택한 에러를 정말 삭제하시겠습니까?"
        onConfirm={confirmDeleteSelected}
      />

      <DeleteConfirmModal
        open={isReviewConfirmOpen}
        onClose={() => setIsReviewConfirmOpen(false)}
        submitting={isReviewSubmitting}
        errorMessage={reviewError}
        titleText="중복 에러 검토를 완료하시겠습니까?"
        confirmText="완료"
        onConfirm={handleConfirmReviewDone}
      />
    </div>
  );
}
