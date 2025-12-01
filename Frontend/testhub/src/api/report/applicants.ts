import { api } from "../client";

export type Applicant = {
  nickName: string;
  reportId: number;
  testCompleteDate: string;
  errorCount: number;
  progressStep: string;
};

export async function fetchApplicants(announcementId: string): Promise<Applicant[]> {
  const res = await api.get<Applicant[]>(`/auth/announcement/${announcementId}/applicants`);
  return res.data;
}
