import { useEffect, useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Info } from "lucide-react"
import { getJiraInfo, initJira, updateJiraInfo } from "@/api/project/index.ts"

type Props = {
  open: boolean
  onClose: () => void
  projectId: number
  onSubmit?: (credentials: JiraCredentials) => void
  submitting?: boolean
  errorMessage?: string | null
  className?: string
}

export type JiraCredentials = {
  /** Jira 사이트 도메인 (예: https://myteam.atlassian.net) */
  login: string
  /** Jira 프로젝트 키 (예: S13ZZ) */
  accessToken: string
}

export default function ProjectJiraSettingModal({
  open,
  onClose,
  projectId,
  onSubmit,
  submitting = false,
  errorMessage,
  className,
}: Props) {
  const [credentials, setCredentials] = useState<JiraCredentials>({ login: "", accessToken: "" })
  const [isEditing, setIsEditing] = useState(false)
  const [loadingPrefill, setLoadingPrefill] = useState(false)

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmittingLocal, setIsSubmittingLocal] = useState(false)
  const [submitCode, setSubmitCode] = useState<number | null>(null)
  const [prefillCode, setPrefillCode] = useState<number | null>(null)

  // 서버에 연동 정보가 이미 있는지 여부 (있으면 수정은 PATCH)
  const [configured, setConfigured] = useState(false)

  // 초기 미연동 안내 노출 조건
  const isInitialNoConfig =
    !loadingPrefill && prefillCode !== null && !credentials.login && !credentials.accessToken

  const JiraIcon = new URL("../../../assets/JiraIcon.png", import.meta.url).href
  const isBusy = submitting || isSubmittingLocal

  const handleChange = (field: keyof JiraCredentials, value: string) => {
    setCredentials((prev) => ({ ...prev, [field]: value }))
  }

  const isFormValid = useMemo(
    () => !!credentials.login && !!credentials.accessToken,
    [credentials]
  )

  const extractStatus = (err: any): number | null => {
    if (err?.response?.status) return Number(err.response.status)
    if (typeof err?.status === "number") return err.status
    if (typeof err?.code === "number") return err.code
    return null
  }

  // 모달 열릴 때 프리필
  useEffect(() => {
    if (!open || !projectId) return
    let mounted = true
    setLoadingPrefill(true)
    setSubmitError(null)
    setPrefillCode(null)

    getJiraInfo(projectId)
      .then((info) => {
        if (!mounted) return
        const isConfigured = !!info?.configured
        setConfigured(isConfigured)
        setCredentials({
          login: info?.jiraDomain ?? "",
          accessToken: info?.projectKey ?? "",
        })
        setIsEditing(!isConfigured) // 연동 있음 → 보기 모드, 없으면 편집 모드
      })
      .catch((err) => {
        if (!mounted) return
        setConfigured(false)
        setPrefillCode(extractStatus(err))
        setCredentials({ login: "", accessToken: "" })
        setIsEditing(true)
      })
      .finally(() => {
        if (mounted) setLoadingPrefill(false)
      })

    return () => {
      mounted = false
    }
  }, [open, projectId])

  const handleSubmit = async () => {
    if (!isFormValid || isBusy) return
    setSubmitError(null)
    setSubmitCode(null)
    setIsSubmittingLocal(true)
    try {
      if (configured) {
        // ✅ 수정 → PATCH /api/auth/jira/{projectId}
        await updateJiraInfo(projectId, {
          jiraDomain: credentials.login.trim(),
          projectKey: credentials.accessToken.trim(),
        })
      } else {
        // ✅ 최초 등록 → POST /api/auth/jira/init
        await initJira({
          projectId,
          jiraDomain: credentials.login.trim(),
          projectKey: credentials.accessToken.trim(),
        })
      }

      onSubmit?.(credentials)
      handleClose()
    } catch (e: any) {
      setSubmitCode(extractStatus(e))
      setSubmitError("ERROR")
    } finally {
      setIsSubmittingLocal(false)
    }
  }

  const handleClose = () => {
    setCredentials({ login: "", accessToken: "" })
    setIsEditing(false)
    setSubmitError(null)
    setSubmitCode(null)
    setPrefillCode(null)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className={cn("bg-white rounded-[10px] p-[32px]", "w-[min(90vw, 480px)]", className)}>
        <div className="flex items-center justify-between mb-[24px]">
          <div className="flex items-center gap-[8px]">
            <img src={JiraIcon} alt="Jira" className="h-5 w-5" />
            <h2 className="text-lg font-bold text-black">지라 설정</h2>
          </div>
          <button onClick={handleClose} className="text-gray-500 hover:text-gray-700 transition-colors" />
        </div>

        {/* 프리필 로딩 */}
        {loadingPrefill && (
          <div className="mb-3 rounded-md bg-gray-50 p-2 text-sm text-gray-600">설정을 불러오는 중...</div>
        )}

        {/* 초기 미연동 안내(파란 영역) */}
        {!loadingPrefill && isInitialNoConfig && (
          <div className="mb-4 flex gap-3 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
            <Info className="h-5 w-5 shrink-0" />
            <div>
              <div className="font-semibold">지라를 연동하여 이슈를 생성해보세요!</div>
              <div className="mt-0.5">아래 정보를 입력하고 “지라 설정하기”를 눌러 연동을 완료하세요.</div>
            </div>
          </div>
        )}

        {/* 폼 */}
        <div className="space-y-[16px] mb-[24px]">
          {/* Domain */}
          <div>
            <label className="block text-sm font-semibold text-black mb-[6px]">지라 도메인</label>
            <Input
              type="text"
              placeholder="예) https://myteam.atlassian.net 까지만 입력해주세요! "
              value={credentials.login}
              onChange={(e) => handleChange("login", e.target.value)}
              disabled={!isEditing || isBusy}
              className="bg-gray-50 border-gray-300 text-sm"
            />
          </div>

          {/* Project Key */}
          <div>
            <label className="block text-sm font-semibold text-black mb-[6px]">프로젝트 키</label>
            <div className="relative">
              <Input
                type="text"
                placeholder="예) S13ZZ"
                value={credentials.accessToken}
                onChange={(e) => handleChange("accessToken", e.target.value)}
                disabled={!isEditing || isBusy}
                className="bg-gray-50 border-gray-300 text-sm pr-10"
              />
            </div>
          </div>

          {/* 저장 에러: 코드만 표기 */}
          {(submitError || errorMessage) && (
            <div className="rounded-md bg-red-50 p-[12px] text-sm text-red-600">
              지라 설정 처리 중 오류가 발생했습니다
              {submitCode !== null ? ` (코드: ${submitCode})` : ""}.
            </div>
          )}
        </div>

        <div className="flex gap-[12px]">
          <Button
            onClick={handleSubmit}
            disabled={!isEditing || !isFormValid || isBusy}
            className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm py-[10px]"
          >
            {isBusy ? "설정 중..." : "지라 설정하기"}
          </Button>

          {/* 보기/수정 모드 토글 */}
          <Button
            onClick={() => setIsEditing((v) => !v)}
            variant="outline"
            disabled={isBusy}
            className="px-[16px] py-[10px] text-sm font-medium border-gray-300 bg-transparent"
          >
            {isEditing ? "수정취소" : "수정하기"}
          </Button>
        </div>

        <div className="mt-[16px] text-xs text-blue-500 space-y-[4px]">
          * 지라 설정 방법을 잘 모르시겠다면,<br />
          아래 링크를 통해 자세한 가이드를 확인하세요.<br />
          <a
            href="/devdashboard/jira/guide"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-blue-600 transition-colors"
          >
            https://k13b206.p.ssafy.io/devdashboard/jira/guide
          </a>
        </div>
      </DialogContent>
    </Dialog>
  )
}