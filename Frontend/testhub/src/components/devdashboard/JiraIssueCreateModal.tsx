import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { X, AlertCircle } from "lucide-react"
import { getJiraInfo } from "@/api/project/index.ts"
import { Link } from "react-router-dom"

type JiraIssueCreateModalProps = {
  isOpen: boolean
  onClose: () => void
  projectId: number
  errorId?: number
  defaultDescription?: string
  status?: string
  onCreated?: (key: string) => void
}

const JiraIcon = new URL("../../../assets/JiraIcon.png", import.meta.url).href

const extractStatus = (err: any): number | null => {
  if (err?.response?.status) return Number(err.response.status)
  if (typeof err?.status === "number") return err.status
  if (typeof err?.code === "number") return err.code
  return null
}

export function JiraIssueCreateModal({
  isOpen,
  onClose,
  projectId,
  errorId,
  defaultDescription = "",
  onCreated,
}: JiraIssueCreateModalProps) {
  const [summary, setSummary] = useState("")
  const [description, setDescription] = useState(defaultDescription)
  const [issueType, setIssueType] = useState<"Story" | "Bug" | "Task">("Story")
  const [submitting, setSubmitting] = useState(false)
  const [errorCode, setErrorCode] = useState<number | null>(null)
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(false)

  const params = new URLSearchParams(location.search)
  const jiraIssueKey = params.get("jiraIssueKey")
  const jiraError = params.get("jiraError")

  // ✅ 기존처럼 URL 파라미터에서 jiraIssueKey / jiraError 처리
  useEffect(() => {
    if (jiraIssueKey) {
      onCreated?.(jiraIssueKey)
      params.delete("jiraIssueKey")
      window.history.replaceState({}, "", `${location.pathname}?${params.toString()}`)
    }

    if (jiraError) {
      params.delete("jiraError")
      params.delete("jiraErrorCode")
      window.history.replaceState({}, "", `${location.pathname}?${params.toString()}`)
    }
  }, [location.search])

  // 초기 Jira 연동 상태 확인
  useEffect(() => {
    if (!isOpen) return
    setDescription(defaultDescription || "")
    setErrorCode(null)
    setConfigured(null)

    const fetchJiraInfo = async () => {
      try {
        setLoading(true)
        const info = await getJiraInfo(projectId)
        setConfigured(!!info?.configured)
      } catch (e) {
        setConfigured(false)
        setErrorCode(extractStatus(e))
      } finally {
        setLoading(false)
      }
    }

    fetchJiraInfo()
  }, [isOpen, projectId, defaultDescription])

  const handleCreateIssue = async () => {
  if (!summary.trim() || submitting) return;

  setSubmitting(true);

  try {
    const urlObj = new URL(window.location.href);
    urlObj.searchParams.set("jiraPopup", "1");
    const returnUrl = urlObj.toString();

    const url =
      `${import.meta.env.VITE_WAS_URL}/api/auth/jira/oauth/start` +
      `?projectId=${encodeURIComponent(projectId)}` +
      `&summary=${encodeURIComponent(summary.trim())}` +
      `&description=${encodeURIComponent(description.trim())}` +
      `&issueType=${encodeURIComponent(issueType)}` +
      `&errorId=${encodeURIComponent(errorId ?? 0)}` +
      `&return=${encodeURIComponent(returnUrl)}`;

    const width = 600;
    const height = 700;

    const popup = window.open(
      url,
      "jira-oauth",
      `scrollbars=yes,resizable=yes,width=${width},height=${height}`
    );

    if (!popup) {
      alert("팝업을 열 수 없습니다. 브라우저 팝업 차단을 확인해주세요.");
      setSubmitting(false);
      return;
    }

    // 🔥 팝업 종료 감지 → 모달 닫기
    const popupCheck = setInterval(() => {
      if (popup.closed) {
        clearInterval(popupCheck);
        setSubmitting(false);
        onClose(); // ⭐ 팝업이 닫히면 모달 자동 종료
      }
    }, 400);

  } catch (e) {
    console.error(e);
    setSubmitting(false);
  }
};
  if (!isOpen) return null

  return createPortal(
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[440px] p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="jira-modal-title"
      >
        {/* 헤더 */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <img src={JiraIcon} alt="" className="w-6 h-6 rounded-md" />
            <h2 id="jira-modal-title" className="text-lg font-semibold text-gray-900">
              지라 이슈 생성
            </h2>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
            aria-label="닫기"
          >
            <X size={20} />
          </button>
        </div>

        {/* 로딩 상태 */}
        {loading && <div className="text-sm text-gray-600">지라 연동 상태를 확인하는 중...</div>}

        {/* 연동 안됨 */}
        {!loading && configured === false && (
          <div className="flex flex-col items-center px-[24px] text-center">
            <AlertCircle className="mb-[4px] h-12 w-12 text-gray-900" strokeWidth={2.5} />
            <h1 className="text-lg font-semibold text-gray-900">지라 연동 정보가 없습니다</h1>
            <p className="mt-[0px] text-body text-gray-700">아래 링크에서 먼저 지라 연동을 진행하세요!</p>
            <Link
              to={`/devdashboard/${projectId}`}
              className="mt-4 inline-flex items-center justify-center rounded-md border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
            >
              프로젝트 설정으로 이동
            </Link>
          </div>
        )}

        {/* 연동된 경우 폼 */}
        {!loading && configured === true && (
          <>
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">요약 (summary)</label>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="예: [FE] 프로토타입 게임"
                onKeyDown={(e) => e.key === "Enter" && handleCreateIssue()}
                disabled={submitting}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">설명</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="에러/상황 설명을 입력하세요."
                disabled={submitting}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none h-24"
              />
            </div>

            {/* 이슈 타입 선택 */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">이슈 타입</label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value as "Story" | "Bug" | "Task")}
                disabled={submitting}
                className="w-full h-10 px-3 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="Story">Story</option>
                <option value="Bug">Bug</option>
                <option value="Task">Task</option>
              </select>
            </div>

            {errorCode !== null && (
              <div className="mb-3 rounded-md bg-red-50 p-2 text-sm text-red-600">
                에러 발생 (코드: {errorCode})
              </div>
            )}

            <button
              onClick={handleCreateIssue}
              disabled={!summary.trim() || submitting}
              className="w-full h-10 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-sm font-medium rounded-md transition-colors"
            >
              {submitting ? "생성 중..." : "이슈 생성하기"}
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  )
}
