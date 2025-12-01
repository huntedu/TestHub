import { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { ErrorVideoCarousel } from "@/components/common/ErrorVideoCarousel";
import { RatingStars } from "@/components/common/RatingStars";
import { fetchReport } from "@/api/report/report";
import { getAnnouncementsByProject } from "@/api/announcement";
import { useReportStore } from "@/store/useReportStore";
import { useProjectStore } from "@/store/useProjectStore";
type Notice = { type: "success" | "error"; message: string };

function NotificationBar({ notice, onClose }: { notice: Notice | null; onClose: () => void }) {
  if (!notice) return null;
  const base = "mb-4 px-4 py-3 rounded-md border text-sm flex items-start justify-between";
  const styles =
    notice.type === "success"
      ? "bg-green-50 border-green-200 text-green-800"
      : "bg-red-50 border-red-200 text-red-700";

  return (
    <div className={`${base} ${styles}`}>
      <div className="pr-4">{notice.message}</div>
      <button
        onClick={onClose}
        className="shrink-0 px-2 py-1 rounded-md border bg-white/60 hover:bg-white text-xs"
      >
        닫기
      </button>
    </div>
  );
}

export default function DevUserReportPage() {
    const location = useLocation();
  const navigate = useNavigate();
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    const issueKey = params.get("jiraIssueKey");
    const webhookOk = params.get("jiraWebhook");
    const errMsg = params.get("jiraError");
    const errCode = params.get("jiraErrorCode");

    let consumed = false;

    if (issueKey) {
      setNotice({
        type: "success",
        message: `지라 이슈가 생성되었습니다. (키: ${issueKey})`,
      });
      params.delete("jiraIssueKey");
      consumed = true;
    }

    if (webhookOk) {
      setNotice({
        type: "success",
        message: `지라 웹훅 등록이 완료되었습니다.`,
      });
      params.delete("jiraWebhook");
      consumed = true;
    }

    if (errMsg) {
      setNotice({
        type: "error",
        message: `지라 연동 중 오류가 발생했습니다: ${decodeURIComponent(errMsg)}${errCode ? ` (코드: ${errCode})` : ""}`,
      });
      params.delete("jiraError");
      params.delete("jiraErrorCode");
      consumed = true;
    }

    if (consumed) {
      navigate({ pathname: url.pathname, search: params.toString() ? `?${params.toString()}` : "" }, { replace: true });
    }
  }, [location.search, navigate]);
  const { projectId, testId, userId } = useParams<{
    projectId: string;
    testId: string;
    userId: string;
  }>();

  const { items: projects, loaded, refreshProjects } = useProjectStore();

  const {
    report,
    loading,
    errorMsg,
    projectName,
    testTitle,
    setReport,
    setLoading,
    setErrorMsg,
    setProjectName,
    setTestTitle,
  } = useReportStore();

  useEffect(() => {
    if (!userId || !projectId || !testId) return;

    const load = async () => {
      try {
        setLoading(true);

        if (!loaded || projects.length === 0) {
          await refreshProjects();
        }

        const currentProject = projects.find(
          (p) => Number(p.id) === Number(projectId)
        );
        if (currentProject) {
          setProjectName(currentProject.title);
        }

        const announcements = await getAnnouncementsByProject(Number(projectId));
        const matched = announcements.find(
          (a) => a.announcementId === Number(testId)
        );
        if (matched) {
          setTestTitle(matched.title);
        }

        const data = await fetchReport(userId);
        setReport(data);
      } catch {
        setErrorMsg("리포트를 불러오는 중 오류가 발생했습니다.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [userId, projectId, testId, loaded, projects, refreshProjects]);

  if (loading) return <div className="text-center mt-10">불러오는 중...</div>;
  if (errorMsg) return <div className="text-center text-red-600">{errorMsg}</div>;
  if (!report) return null;

  const userNick = report.nickname || "테스터";

  return (
    <div className="w-full min-h-screen bg-[#F8F6F5]">
      <div className="px-[28px] py-8 max-w-[1200px] mx-auto">
        <NotificationBar notice={notice} onClose={() => setNotice(null)} />
        <Breadcrumbs
          items={[
            { label: projectName || "프로젝트", to: `/devdashboard/${projectId}` },
            {
              label: testTitle || "테스트 상세",
              to: `/devdashboard/${projectId}/tests/${testId}`,
            },
            { label: `${userNick}의 리포트` },
          ]}
        />

        <header className="mb-8">
          <h1 className="mt-2 text-[28px] font-bold text-gray-900 leading-tight">
            {userNick}의 리포트
          </h1>
        </header>
        
        <div className="-mx-[28px] px-[78px] mb-10">
          {report.errors && report.errors.length > 0 ? (
            <ErrorVideoCarousel 
            errors={report.errors}
            projectId={Number(projectId)} />
          ) : (
            <div className="text-gray-500 text-center py-10">
              등록된 에러 영상이 없습니다.
            </div>
          )}
        </div>

        {/* AI 에러 요약 섹션 (최소 수정 버전) */}
        <section className="mt-8 mb-8 border border-gray-300 rounded-[10px] bg-white shadow-sm px-8 py-6">
          <h2 className="text-[20px] font-bold text-gray-900 mb-3">AI 에러 요약</h2>

          {(() => {
            let parsedSummary: Record<string, any> | null = null;
            try {
              if (typeof report.aiSummary === "string") {
                parsedSummary = JSON.parse(report.aiSummary);
              } else if (typeof report.aiSummary === "object" && report.aiSummary !== null) {
                parsedSummary = report.aiSummary;
              }
            } catch {
              parsedSummary = null;
            }

            const severityMap: Record<string, string> = {
              critical: "치명적",
              high: "높음",
              medium: "중간",
              low: "낮음",
              lowest: "최하",
            };

            const colorMap: Record<string, string> = {
              critical: "text-red-600",
              high: "text-orange-500",
              medium: "text-yellow-500",
              low: "text-green-600",
              lowest: "text-gray-500",
            };

            const severityOrder = ["critical", "high", "medium", "low", "lowest"];

            // Object.entries 로 변경하여 인덱스 보존
            const entries =
              parsedSummary?.byIndex
                ? Object.entries(parsedSummary.byIndex)
                    .filter(([_, item]: [string, any]) => item.summary && item.severity)
                    .sort(
                      ([, a]: [string, any], [, b]: [string, any]) =>
                        severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity)
                    )
                : [];

            if (!entries.length) {
              return (
                <p className="text-[16px] text-gray-700 leading-relaxed">
                  AI 요약이 제공되지 않았습니다.
                </p>
              );
            }

            return (
              <ul className="space-y-2 text-[16px] text-gray-700 leading-relaxed">
                {entries.map(([errorIndex, item]: [string, any]) => (
                  <li key={errorIndex}>
                    <strong className={colorMap[item.severity] || "text-gray-700"}>
                      {severityMap[item.severity] ?? item.severity}
                    </strong>
                    {": "}
                    {item.summary}
                    <span className="text-gray-500">
                      {" ("}{Number(errorIndex) + 1}{"번 오류)"}
                    </span>
                  </li>
                ))}
              </ul>
            );
          })()}
        </section>

        <section className="border border-gray-300 rounded-[10px] bg-white shadow-sm px-8 py-6">
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-[20px] font-bold text-gray-900">총평</h2>
            <div className="mt-[2px]">
              <RatingStars value={report.evaluationScore} readOnly />
            </div>
          </div>
          <p className="text-[16px] text-gray-700 leading-relaxed">
            {report.overallReview}
          </p>
        </section>
      </div>
    </div>
  );
}
