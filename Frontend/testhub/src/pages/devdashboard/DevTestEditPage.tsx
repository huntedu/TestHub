// src/pages/devdashboard/DevTestEditPage.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, X, Check } from "lucide-react";
import TextButton from "@/components/common/TextButton";
import IconTextButton from "@/components/common/IconTextButton";
import { PATH } from "@/app/path";
import { InputBar } from "@/components/common/InputBar";
import {
  getAnnouncementDetail,
  updateAnnouncement,
  validateAnnouncementUrl,
} from "@/api/announcement";
import { useProjectStore } from "@/store/useProjectStore";
import {
  Field,
  FieldError,
  LineRow,
  IconButton,
  HourPicker,
} from "@/components/devdashboard/AnnouncementFormParts";
import { validateAnnouncement, onlyDigits, splitISO } from "@/lib/AnnouncementFormUtils";

type ErrKey =
  | "title"
  | "desc"
  | "goals"
  | "notices"
  | "testDate"
  | "postDate"
  | "headcount"
  | "reward"
  | "testLink";

export default function DevTestEditPage() {
  const navigate = useNavigate();
  const { projectId, testId } = useParams<{ projectId: string; testId: string }>();

  const { items, loadProjects, getTitleById } = useProjectStore();
  useEffect(() => {
    if (items.length === 0) void loadProjects();
  }, [items.length, loadProjects]);

  const numericPid = Number(projectId);
  const numericTid = Number(testId);

  const projectTitle = useMemo(() => {
    if (!Number.isFinite(numericPid)) return "Project";
    const title = typeof getTitleById === "function" ? getTitleById(numericPid) : undefined;
    return title ?? `Project ${numericPid}`;
  }, [numericPid, getTitleById]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [testLink, setTestLink] = useState("");
  const [initialTestLink, setInitialTestLink] = useState("");
  const [serviceDesc, setServiceDesc] = useState("");
  const [goals, setGoals] = useState<string[]>([""]);
  const [notices, setNotices] = useState<string[]>([""]);
  const [testDate, setTestDate] = useState("2025-01-01");
  const [testTime, setTestTime] = useState("00:00");
  const [postDate, setPostDate] = useState("2025-01-01");
  const [postTime, setPostTime] = useState("00:00");
  const [headcount, setHeadcount] = useState("");
  const [reward, setReward] = useState("");

  const [existingOriginalName, setExistingOriginalName] = useState<string | undefined>(undefined);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [errors, setErrors] = useState<Partial<Record<ErrKey, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [linkCheckStatus, setLinkCheckStatus] = useState<
    "idle" | "checking" | "ok" | "error"
  >("idle");
  const [linkCheckMessage, setLinkCheckMessage] = useState<string | null>(null);

  // URL 검증 요청 시퀀스 (늦게 도착한 응답 무시용)
  const linkCheckSeqRef = useRef(0);

  // 현재 링크와 최초 로드된 링크 비교
  const trimmedCurrentLink = testLink.trim();
  const trimmedInitialLink = initialTestLink.trim();
  const linkChanged = trimmedCurrentLink !== trimmedInitialLink;

  const sectionRefs = {
    title: useRef<HTMLDivElement>(null),
    testLink: useRef<HTMLDivElement>(null),
    desc: useRef<HTMLDivElement>(null),
    goals: useRef<HTMLDivElement>(null),
    notices: useRef<HTMLDivElement>(null),
    testDate: useRef<HTMLDivElement>(null),
    postDate: useRef<HTMLDivElement>(null),
    headcount: useRef<HTMLDivElement>(null),
    reward: useRef<HTMLDivElement>(null),
  } as const;

  function scrollToError(key: ErrKey) {
    requestAnimationFrame(() => {
      const el = sectionRefs[key]?.current;
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      (el as HTMLElement).focus?.();
    });
  }

  const handleSelectFile = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
    fileInputRef.current?.click();
  };

  useEffect(() => {
    let active = true;

    async function fetchDetail() {
      if (!Number.isFinite(numericTid)) {
        setLoadError("잘못된 접근입니다.");
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError(null);

      try {
        const data = await getAnnouncementDetail(numericTid);

        const fetchedLink = data.testLink ?? "";

        setTitle(data.title ?? "");
        setTestLink(fetchedLink);
        setInitialTestLink(fetchedLink);
        setServiceDesc(data.description ?? "");
        setGoals((data.testGoals?.length ? data.testGoals : [""]).slice(0, 5));
        setNotices((data.testNotices?.length ? data.testNotices : [""]).slice(0, 5));

        const t = splitISO(data.testEndDate);
        const p = splitISO(data.recruitEndDate);
        setTestDate(t.date);
        setTestTime(t.time);
        setPostDate(p.date);
        setPostTime(p.time);

        setHeadcount(String(data.testMaxApplicant ?? ""));
        setReward(String(data.testPayment ?? ""));

        setExistingOriginalName(data.representativeOriginName ?? undefined);

        setLinkCheckStatus("idle");
        setLinkCheckMessage(null);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "상세 조회 중 오류가 발생했습니다.";
        if (active) setLoadError(msg);
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchDetail();
    return () => {
      active = false;
    };
  }, [numericTid]);

  const addGoal = () => setGoals((p) => (p.length >= 5 ? p : [...p, ""]));
  const addNotice = () => setNotices((p) => (p.length >= 5 ? p : [...p, ""]));
  const removeGoal = (idx: number) =>
    setGoals((p) => (p.length <= 1 ? p : p.filter((_, i) => i !== idx)));
  const removeNotice = (idx: number) =>
    setNotices((p) => (p.length <= 1 ? p : p.filter((_, i) => i !== idx)));

  const handleValidateLink = async () => {
    const value = trimmedCurrentLink;
    if (!value) {
      setErrors((prev) => ({ ...prev, testLink: "테스트 링크를 입력해주세요." }));
      scrollToError("testLink");
      return;
    }

    // 기존 에러/메시지 먼저 지우기
    setErrors((prev) => ({ ...prev, testLink: undefined }));
    setLinkCheckMessage(null);

    // 이번 요청 시퀀스 번호 저장
    const currentSeq = linkCheckSeqRef.current + 1;
    linkCheckSeqRef.current = currentSeq;

    setLinkCheckStatus("checking");
    setLinkCheckMessage(null);

    const TIMEOUT_MS = 3000;

    try {
      await Promise.race([
        validateAnnouncementUrl(value),
        new Promise<never>((_, reject) =>
          setTimeout(() => {
            reject(new Error("__timeout"));
          }, TIMEOUT_MS)
        ),
      ]);

      // 더 새로운 요청이 이미 실행된 경우라면 이 응답은 버림
      if (linkCheckSeqRef.current !== currentSeq) return;

      setLinkCheckStatus("ok");
      setLinkCheckMessage("접속 가능한 링크로 확인되었어요.");
      setErrors((prev) => ({ ...prev, testLink: undefined }));
    } catch (e) {
      // 더 새로운 요청이 이미 실행된 경우라면 이 응답은 버림
      if (linkCheckSeqRef.current !== currentSeq) return;

      const isTimeout = e instanceof Error && e.message === "__timeout";
      const message = isTimeout
        ? "잘못된 URL입니다. 접속이 불가능한 링크예요."
        : e instanceof Error
        ? e.message
        : "테스트 링크 검증 중 오류가 발생했습니다.";

      setLinkCheckStatus("error");
      setLinkCheckMessage(message);
      setErrors((prev) => ({ ...prev, testLink: message }));
    }
  };

  const handleSubmit = async () => {
    setErrors({});
    setSubmitError(null);

    // 링크를 변경한 경우에만 검증을 강제
    if (linkChanged && linkCheckStatus !== "ok") {
      setErrors((prev) => ({
        ...prev,
        testLink: "테스트 링크를 먼저 검증해주세요.",
      }));
      scrollToError("testLink");
      return;
    }

    const v = validateAnnouncement(
      {
        title,
        testLink: trimmedCurrentLink,
        description: serviceDesc,
        goals,
        notices,
        testDate,
        testTime,
        postDate,
        postTime,
        headcount,
        reward,
        imageFile,
      },
      { requireImage: false }
    );
    if (!v.ok) {
      setErrors({ [v.key]: v.msg });
      scrollToError(v.key);
      return;
    }

    try {
      setSubmitting(true);
      const testEndDate = `${testDate}T${testTime}:00`;
      const recruitEndDate = `${postDate}T${postTime}:00`;

      await updateAnnouncement(
        numericTid,
        {
          title: title.trim(),
          description: serviceDesc.trim(),
          testGoals: goals.map((x) => x.trim()).filter(Boolean),
          testNotices: notices.map((x) => x.trim()).filter(Boolean),
          testEndDate,
          recruitEndDate,
          testMaxApplicant: Number(onlyDigits(headcount)),
          testPayment: Number(onlyDigits(reward)),
          testLink: trimmedCurrentLink,
        },
        imageFile || undefined
      );

      if (projectId) navigate(PATH.devdashboard.project(projectId));
      else navigate(-1);
    } catch (e) {
      const message =
        e instanceof Error
          ? e.message
          : "수정 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
      setSubmitError(message);
      scrollToError("title");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (projectId) navigate(PATH.devdashboard.project(projectId));
    else navigate(-1);
  };

  const handleSelectFileClick = () => {
    handleSelectFile();
  };

  if (loading) {
    return (
      <main className="p-[32px]">
        <h1 className="text-title">테스트 공고 수정</h1>
        <p className="mt-3 text-body text-gray-700">불러오는 중…</p>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="p-[32px]">
        <h1 className="text-title">테스트 공고 수정</h1>
        <p className="mt-3 text-body text-primary">{loadError}</p>
        <div className="mt-4">
          <TextButton
            label="뒤로 가기"
            variant="white"
            className="text-body"
            onClick={() => navigate(-1)}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-full overflow-x-hidden p-[32px] relative">
      <h1 className="mb-[16px] text-title text-gray-900">
        <span className="mr-[6px]">&lsquo;{projectTitle}&rsquo;</span> 테스트 공고 수정
      </h1>

      <section className="w-full box-border rounded-[10px] border border-gray-300 bg-white p-[20px]">
        <Field ref={sectionRefs.title} label="테스트 제목" hint="*최대 20자 (필수)">
          <InputBar
            value={title}
            onChange={(v) => setTitle(v.slice(0, 20))}
            placeholder="테스트 제목을 입력하세요"
            className="w-full max-w-[500px] pl-[10px]"
          />
          {errors.title && <FieldError message={errors.title} />}
        </Field>

        <Field ref={sectionRefs.testLink} label="테스트 링크" hint="*전체 주소 (필수)">
          <div className="flex items-center gap-[8px]">
            <InputBar
              value={testLink}
              onChange={(v) => {
                const next = v.slice(0, 100);
                setTestLink(next);
                setLinkCheckStatus("idle");
                setLinkCheckMessage(null);
                setErrors((prev) => ({ ...prev, testLink: undefined }));
              }}
              placeholder="접속 가능한 전체 주소를 작성해주세요. 예) https://www.testhub.com"
              className="w-full max-w-[500px] pl-[10px]"
            />
            <TextButton
              label={linkCheckStatus === "checking" ? "검증 중..." : "검증하기"}
              variant="white"
              className="h-[36px] whitespace-nowrap text-body hover:opacity-90 active:opacity-80"
              onClick={handleValidateLink}
              disabled={
                !trimmedCurrentLink ||
                linkCheckStatus === "checking" ||
                !linkChanged ||
                linkCheckStatus === "ok"
              }
            />
          </div>
          {linkCheckStatus === "ok" && !errors.testLink && linkCheckMessage && (
            <p className="mt-[6px] ml-[10px] text-caption text-green-600">
              {linkCheckMessage}
            </p>
          )}
          {errors.testLink && <FieldError message={errors.testLink} />}
        </Field>

        <Field ref={sectionRefs.desc} label="서비스 소개" hint="*최대 150자 (필수)">
          <textarea
            maxLength={150}
            value={serviceDesc}
            onChange={(e) => setServiceDesc(e.target.value)}
            className="bg-white border border-gray-300 rounded-[5px] px-4 py-3 outline-none placeholder:text-gray-700 text-gray-900 text-body h-[120px] w-full max-w-[500px] resize-none pl-[10px] pt-[6px]"
            placeholder="서비스를 처음 접하는 유저들을 위해 소개를 작성해주세요."
          />
          {errors.desc && <FieldError message={errors.desc} />}
        </Field>

        <Field ref={sectionRefs.goals} label="테스트 목표" hint="*최대 4개, 각 35자 (필수)">
          <div className="flex flex-col gap-[8px]">
            {goals.map((v, i) => {
              const isLast = i === goals.length - 1;
              const canAddMore = goals.length < 4;
              return (
                <LineRow key={`goal-${i}`}>
                  <InputBar
                    value={v}
                    onChange={(nv) =>
                      setGoals((prev) =>
                        prev.map((x, idx) => (idx === i ? nv.slice(0, 35) : x))
                      )
                    }
                    placeholder="유저가 더 집중해서 테스트했으면 하는 부분을 작성해주세요."
                    className="w-full max-w-[500px] pl-[10px]"
                  />
                  {isLast && canAddMore && (
                    <IconButton ariaLabel="목표 추가" onClick={addGoal}>
                      <Plus className="h-5 w-5" />
                    </IconButton>
                  )}
                  {i !== 0 && (
                    <IconButton ariaLabel="삭제" onClick={() => removeGoal(i)}>
                      <X className="h-5 w-5" />
                    </IconButton>
                  )}
                </LineRow>
              );
            })}
          </div>
          {errors.goals && <FieldError message={errors.goals} />}
        </Field>

        <Field ref={sectionRefs.notices} label="테스트 유의사항" hint="*최대 4개, 각 35자 (선택)">
          <div className="flex flex-col gap-[8px]">
            {notices.map((v, i) => {
              const isLast = i === notices.length - 1;
              const canAddMore = goals.length < 4;
              return (
                <LineRow key={`notice-${i}`}>
                  <InputBar
                    value={v}
                    onChange={(nv) =>
                      setNotices((prev) =>
                        prev.map((x, idx) => (idx === i ? nv.slice(0, 35) : x))
                      )
                    }
                    placeholder="테스트를 진행하며 주의해야할 점을 작성해주세요."
                    className="w-full max-w-[500px] pl-[10px]"
                  />
                  {isLast && canAddMore && (
                    <IconButton ariaLabel="유의사항 추가" onClick={addNotice}>
                      <Plus className="h-5 w-5" />
                    </IconButton>
                  )}
                  {i !== 0 && (
                    <IconButton ariaLabel="삭제" onClick={() => removeNotice(i)}>
                      <X className="h-5 w-5" />
                    </IconButton>
                  )}
                </LineRow>
              );
            })}
          </div>
          {errors.notices && <FieldError message={errors.notices} />}
        </Field>

        <Field ref={sectionRefs.postDate} label="공고 마감 일시" hint="*현재 시간 이후 (필수)">
          <div className="flex items-center gap-[8px]">
            <div className="rounded-[5px] border border-gray-300 bg-white px-[10px] py-[8px]">
              <input
                type="date"
                value={postDate}
                onChange={(e) => setPostDate(e.target.value)}
                className="text-body text-black appearance-none border-0 bg-transparent outline-none"
              />
            </div>
            <HourPicker value={postTime} onChange={setPostTime} />
          </div>
          {errors.postDate && <FieldError message={errors.postDate} />}
        </Field>

        <Field
          ref={sectionRefs.testDate}
          label="테스트 마감 일시"
          hint="*공고 마감 일시보다 최소 1시간 이후 (필수)"
        >
          <div className="flex items-center gap-[8px]">
            <div className="rounded-[5px] border border-gray-300 bg-white px-[10px] py-[8px]">
              <input
                type="date"
                value={testDate}
                onChange={(e) => setTestDate(e.target.value)}
                className="text-body text-black appearance-none border-0 bg-transparent outline-none"
              />
            </div>
            <HourPicker value={testTime} onChange={setTestTime} />
          </div>
          {errors.testDate && <FieldError message={errors.testDate} />}
        </Field>

        <Field ref={sectionRefs.headcount} label="테스트 인원 수" hint="*필수">
          <div className="flex w-[240px] items-center gap-[8px]">
            <InputBar
              value={headcount}
              onChange={(v) => setHeadcount(onlyDigits(v))}
              type="text"
              placeholder=""
              className="w-full pl-[10px]"
            />
            <span className="text-body text-gray-700">명</span>
          </div>
          {errors.headcount && <FieldError message={errors.headcount} />}
        </Field>

        <Field ref={sectionRefs.reward} label="테스트 1인당 리워드" hint="*최대 999,999원 (필수)">
          <div className="flex w-[240px] items-center gap-[8px]">
            <InputBar
              value={reward}
              onChange={(v) => {
                const digits = onlyDigits(v);
                if (!digits) {
                  setReward("");
                  return;
                }
                const n = Number(digits);
                const capped = Math.min(Number.isNaN(n) ? 0 : n, 999_999);
                setReward(String(capped));
              }}
              type="text"
              placeholder=""
              className="w-full max-w-[500px] pl-[10px]"
            />
            <span className="text-body text-gray-700">원</span>
          </div>
          {errors.reward && <FieldError message={errors.reward} />}
        </Field>

        <Field
          label="대표 이미지"
          hint="*선택 시 교체 / 16:9 비율이 아닌 이미지는 일부 화면에서 잘려 보일 수 있습니다."
        >
          <p className="mt-[0px] mb-[8px] ml-1 text-body text-gray-700">
            기존 이미지명{existingOriginalName ? ` : ${existingOriginalName}` : " : (없음)"}
          </p>
          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              onClick={handleSelectFileClick}
              disabled={!!imageFile}
              className="h-[36px] rounded-[5px] border border-gray-300 px-[12px] text-body text-black bg-white
                         disabled:opacity-50 hover:enabled:opacity-90 active:enabled:opacity-80"
            >
              선택
            </button>

            {imageFile && (
              <>
                <p className="text-body text-black ml-[4px] pb-[2px]">{imageFile.name}</p>
                <button
                  type="button"
                  onClick={() => {
                    setImageFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="ml-[6px] inline-flex h-[24px] w-[24px] items-center justify-center rounded-[5px]
                             border border-gray-300 hover:opacity-80"
                  aria-label="파일 삭제"
                  title="선택 취소"
                >
                  <X className="h-4 w-4" />
                </button>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
            />
          </div>
        </Field>

        {submitError && (
          <div className="mt-2 rounded-md bg-red-50 px-[12px] py-[8px] text-body text-primary">
            {submitError}
          </div>
        )}
      </section>

      <div className="sticky bottom-0 inset-x-0 -mx-[32px] z-50 px-[32px] py-[12px]">
        <div className="flex items-center justify-end gap-[8px]">
          <TextButton
            label="수정 취소"
            variant="white"
            className="text-body hover:opacity-90 active:opacity-80"
            onClick={handleCancel}
          />
          <IconTextButton
            icon={<Check className="h-5 w-5" />}
            label={submitting ? "수정 중..." : "수정"}
            variant="primary"
            className="text-body hover:opacity-90 active:opacity-80"
            onClick={handleSubmit}
          />
        </div>
      </div>
    </main>
  );
}
