// src/store/useReportStore.ts
import { create } from 'zustand';
import type { ReportResponse } from '@/api/report/report';

type ReportState = {
  report: ReportResponse | null;
  loading: boolean;
  errorMsg: string;
  projectName: string;
  testTitle: string;
  setReport: (data: ReportResponse) => void;
  setLoading: (loading: boolean) => void;
  setErrorMsg: (msg: string) => void;
  setProjectName: (name: string) => void;
  setTestTitle: (title: string) => void;
};

export const useReportStore = create<ReportState>((set) => ({
  report: null,
  loading: true,
  errorMsg: '',
  projectName: '',
  testTitle: '',
  
  setReport: (data) => set({ report: data }),
  setLoading: (loading) => set({ loading }),
  setErrorMsg: (msg) => set({ errorMsg: msg }),
  setProjectName: (name) => set({ projectName: name }),
  setTestTitle: (title) => set({ testTitle: title }),
}));
