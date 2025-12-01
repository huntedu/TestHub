import { api } from "../client";

export type ReportError = {
  errorId?: number;
  imageUrl?: string;
  videoUrl?: string;
  comment: string;
  status: string;
};

export type ReportResponse = {
  overallReview: string;
  aiSummary: string | null;
  nickname: string;
  evaluationScore: number;
  errors: ReportError[]; 
};

export async function fetchReport(reportId: string): Promise<ReportResponse> {
  const res = await api.get<ReportResponse>(`/auth/report/${reportId}`);
  return res.data;
}
