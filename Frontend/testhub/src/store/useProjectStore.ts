// src/store/useProjectStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getProjectsByUser, postProject, patchProject, deleteProject } from '@/api/project';
import type { ProjectDto } from '@/api/project/types';
import type { ApiError } from '@/api/client';

type Status = 'idle' | 'loading' | 'success' | 'error';

type ProjectState = {
  items: ProjectDto[];
  selectedProjectId: number | null;
  status: Status;
  errorMessage: string | null;
  loaded: boolean;
  isFetching: boolean;
  lastFetchAt: number;
};

type ProjectActions = {
  loadProjects: () => Promise<void>;
  refreshProjects: () => Promise<void>;
  selectProject: (projectId: number) => void;
  addProject: (name: string) => Promise<number>;
  updateProject: (projectId: number, name: string) => Promise<void>;
  removeProject: (projectId: number) => Promise<void>;
  getTitleById: (projectId: number) => string | undefined;
  getMinProjectId: () => number | null;
  reset: () => void;
};

const THROTTLE_MS = 1000;

function shallowEqualProjects(a: ProjectDto[], b: ProjectDto[]) {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].id !== b[i].id || a[i].title !== b[i].title) return false;
  }
  return true;
}

// 응답 → { id, title } 정규화
function normalizeProjects(raw: unknown[]): ProjectDto[] {
  const result: ProjectDto[] = [];
  for (const item of raw as Array<Record<string, unknown>>) {
    const idLike =
      item?.id ??
      item?.projectId ??
      (item as Record<string, unknown>)?.projectID ??
      (item as Record<string, unknown>)?.project_id;

    const titleLike =
      item?.title ??
      (item as Record<string, unknown>)?.name ??
      (item as Record<string, unknown>)?.projectName;

    const idNum = typeof idLike === 'string' ? Number(idLike) : (idLike as number);
    const titleStr = typeof titleLike === 'string' ? titleLike : String(titleLike ?? '');

    if (Number.isFinite(idNum) && titleStr.trim()) {
      result.push({ id: idNum, title: titleStr.trim() });
    }
  }
  return result;
}

export const useProjectStore = create<ProjectState & ProjectActions>()(
  persist(
    (set, get) => ({
      items: [],
      selectedProjectId: null,
      status: 'idle',
      errorMessage: null,
      loaded: false,
      isFetching: false,
      lastFetchAt: 0,

      reset: () =>
        set({
          items: [],
          selectedProjectId: null,
          status: 'idle',
          errorMessage: null,
          loaded: false,
          isFetching: false,
          lastFetchAt: 0,
        }),

      loadProjects: async () => {
        const { isFetching, loaded, lastFetchAt } = get();

        const now = Date.now();
        if (isFetching || loaded) return;
        if (now - lastFetchAt < THROTTLE_MS) return;

        set({ isFetching: true, status: 'loading', errorMessage: null, lastFetchAt: now });
        try {
          const raw = await getProjectsByUser();
          const list = normalizeProjects(raw as unknown[]);
          set((prev) => {
            const next: Partial<ProjectState> = {
              status: 'success',
              loaded: true,
              isFetching: false,
            };
            if (!shallowEqualProjects(prev.items, list)) next.items = list;

            if (!prev.selectedProjectId && list.length > 0) {
              const ids = list.map((p) => p.id).filter((n) => Number.isFinite(n));
              const min = ids.length ? Math.min(...ids) : null;
              next.selectedProjectId = min ?? null;
            }
            return next as ProjectState;
          });
        } catch (e) {
          const err = e as ApiError;
          if (err.status === 401 || err.status === 403) {
            get().reset();
            return;
          }
          set({
            status: 'error',
            errorMessage: err.message ?? 'failed to load projects',
            loaded: true,
            isFetching: false,
          });
        }
      },

      refreshProjects: async () => {
        const { isFetching, lastFetchAt } = get();

        const now = Date.now();
        if (isFetching) return;
        if (now - lastFetchAt < THROTTLE_MS) return;

        set({ isFetching: true, errorMessage: null, lastFetchAt: now });
        try {
          const raw = await getProjectsByUser();
          const list = normalizeProjects(raw as unknown[]);
          set((prev) => {
            const next: Partial<ProjectState> = {
              status: 'success',
              loaded: true,
              isFetching: false,
            };
            if (!shallowEqualProjects(prev.items, list)) next.items = list;

            const current = prev.selectedProjectId;
            const ids = list.map((p) => p.id).filter((n) => Number.isFinite(n));
            const min = ids.length ? Math.min(...ids) : null;
            const nextSelected = !current || (min != null && !ids.includes(current)) ? min : current;
            next.selectedProjectId = nextSelected ?? null;
            return next as ProjectState;
          });
        } catch (e) {
          const err = e as ApiError;
          if (err.status === 401 || err.status === 403) {
            get().reset();
            return;
          }
          set({
            status: 'error',
            errorMessage: err.message ?? 'failed to refresh projects',
            loaded: true,
            isFetching: false,
          });
        }
      },

      selectProject: (projectId: number) => set({ selectedProjectId: projectId }),

      // 생성 → 응답의 projectId 반환 (낙관적 반영 + 즉시 선택 + 비동기 동기화)
      addProject: async (name: string) => {
        const { isFetching } = get();
        if (isFetching) return Promise.reject(new Error('busy'));
        set({ isFetching: true, errorMessage: null });
        try {
          const created = await postProject({ title: name }); // { projectId, title }
          const newId = created.projectId;

          // ✅ 낙관적 반영: 즉시 목록/선택 상태 갱신 (사이드바/상세에서 바로 제목 렌더)
          set((prev) => {
            const exists = prev.items.some((p) => p.id === newId);
            const nextItems = exists ? prev.items : [...prev.items, { id: newId, title: created.title }];
            return {
              items: nextItems,
              selectedProjectId: newId,
              status: 'success',
              loaded: true,
            };
          });

          // ✅ 서버 기준 최신화는 비동기로 동작 (스로틀 무시하도록 lastFetchAt 초기화)
          set({ lastFetchAt: 0 });
          void get().refreshProjects();

          if (!Number.isFinite(newId)) throw new Error('invalid new project id');
          return newId;
        } catch (e) {
          const err = e as ApiError;
          if (err.status === 401 || err.status === 403) {
            get().reset();
            throw e;
          }
          set({ status: 'error', errorMessage: err.message ?? 'failed to add project' });
          throw e;
        } finally {
          set({ isFetching: false });
        }
      },

      updateProject: async (projectId: number, name: string) => {
        const { isFetching } = get();
        if (isFetching) return;
        set({ isFetching: true, errorMessage: null });
        try {
          await patchProject(projectId, { title: name });
          await get().refreshProjects();
        } catch (e) {
          const err = e as ApiError;
          if (err.status === 401 || err.status === 403) {
            get().reset();
            throw e;
          }
          set({ status: 'error', errorMessage: err.message ?? 'failed to update project' });
          throw e;
        } finally {
          set({ isFetching: false });
        }
      },

      removeProject: async (projectId: number) => {
        const { isFetching } = get();
        if (isFetching) return;
        set({ isFetching: true, errorMessage: null });
        try {
          await deleteProject(projectId);
          await get().refreshProjects();
        } catch (e) {
          const err = e as ApiError;
          if (err.status === 401 || err.status === 403) {
            get().reset();
            throw e;
          }
          set({ status: 'error', errorMessage: err.message ?? 'failed to delete project' });
          throw e;
        } finally {
          set({ isFetching: false });
        }
      },

      getTitleById: (projectId: number) => {
        return get().items.find((p) => p.id === projectId)?.title;
      },

      getMinProjectId: () => {
        const ids = get()
          .items
          .map((p) => Number(p.id))
          .filter((n) => Number.isFinite(n));
        if (ids.length === 0) return null;
        const min = Math.min(...ids);
        return Number.isFinite(min) ? min : null;
      },
    }),
    {
      name: 'project-store',
      partialize: (state) => ({
        selectedProjectId: state.selectedProjectId,
      }),
    }
  )
);
