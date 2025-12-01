// src/lib/AnnouncementFormUtils.ts
export type ErrKeyBase =
  | "title"
  | "desc"
  | "goals"
  | "notices"
  | "testDate"
  | "postDate"
  | "headcount"
  | "reward"
  | "testLink";

export type ErrKeyWithImage = ErrKeyBase | "image";

export type ValidationResult<K extends string> = { ok: true } | { ok: false; key: K; msg: string };

export function onlyDigits(v: string): string {
  return v.replace(/[^\d]/g, "");
}

export function splitISO(iso: string | undefined): { date: string; time: string } {
  if (!iso) return { date: "2025-01-01", time: "00:00" };
  const d = new Date(iso);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const HH = String(d.getHours()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: `${HH}:00` };
}

type ValidateInput = {
  title: string;
  testLink: string;
  description: string;
  goals: string[];
  notices: string[];
  testDate: string; // "YYYY-MM-DD"
  testTime: string; // "HH:00"
  postDate: string;
  postTime: string;
  headcount: string;
  reward: string;
  imageFile: File | null; // 생성에서는 필수, 수정에서는 무시
};

// 오버로드 시그니처
export function validateAnnouncement(
  input: ValidateInput,
  options: { requireImage: true }
): ValidationResult<ErrKeyWithImage>;
export function validateAnnouncement(
  input: ValidateInput,
  options: { requireImage: false }
): ValidationResult<ErrKeyBase>;

// 구현
export function validateAnnouncement(
  input: ValidateInput,
  options: { requireImage: boolean }
): ValidationResult<ErrKeyWithImage> {
  const {
    title,
    testLink,
    description,
    goals,
    notices,
    testDate,
    testTime,
    postDate,
    postTime,
    headcount,
    reward,
    imageFile,
  } = input;

  const t = title.trim();
  const link = testLink.trim();
  const d = description.trim();
  const g = goals.map((x) => x.trim()).filter(Boolean);
  const n = notices.map((x) => x.trim()).filter(Boolean);

  if (!t) return { ok: false, key: "title", msg: "테스트 제목은 필수입니다." };
  if (t.length > 20) return { ok: false, key: "title", msg: "테스트 제목은 최대 20자까지 입력할 수 있어요." };

  if (!link) return { ok: false, key: "testLink", msg: "테스트 링크는 필수입니다." };
  if (link.length > 100) return { ok: false, key: "testLink", msg: "테스트 링크는 100자 이내로 입력해주세요." };

  if (!d) return { ok: false, key: "desc", msg: "서비스 소개는 필수입니다." };
  if (d.length > 200) return { ok: false, key: "desc", msg: "서비스 소개는 최대 200자까지 입력할 수 있어요." };

  if (g.length === 0) return { ok: false, key: "goals", msg: "테스트 목표를 최소 1개 이상 작성해주세요." };
  if (g.some((x) => x.length > 40))
    return { ok: false, key: "goals", msg: "각 테스트 목표는 최대 40자까지 입력할 수 있어요." };

  if (n.some((x) => x.length > 40))
    return { ok: false, key: "notices", msg: "각 테스트 유의사항은 최대 40자까지 입력할 수 있어요." };

  const HOUR = 3600 * 1000;
  const nowMs = Date.now();
  const postDt = new Date(`${postDate}T${postTime}:00`).getTime();
  if (postDt <= nowMs) {
    return { ok: false, key: "postDate", msg: "공고 마감은 현재 시간 이후여야 합니다." };
  }

  const testDt = new Date(`${testDate}T${testTime}:00`).getTime();
  if (testDt <= nowMs) {
    return { ok: false, key: "testDate", msg: "테스트 마감은 현재 시간 이후여야 합니다." };
  }
  if (testDt < postDt + HOUR) {
    return { ok: false, key: "testDate", msg: "테스트 마감은 공고 마감보다 최소 1시간 늦어야 합니다." };
  }

  const headNum = Number(onlyDigits(headcount));
  const rewardNum = Number(onlyDigits(reward));

  if (!headNum) {
    return { ok: false, key: "headcount", msg: "테스트 인원 수를 올바르게 입력해주세요." };
  }

  // ✅ 리워드: 필수 + 0 이상 + 숫자 + 상한 999,999
  if (reward === "" || Number.isNaN(rewardNum) || rewardNum < 0) {
    return { ok: false, key: "reward", msg: "1인당 리워드를 올바르게 입력해주세요." };
  }

  if (rewardNum > 999_999) {
    return {
      ok: false,
      key: "reward",
      msg: "리워드는 1,000,000원보다 작아야 합니다.",
    };
  }

  if (options.requireImage && !imageFile) {
    return { ok: false, key: "image", msg: "대표 이미지를 1개 등록해주세요." };
  }

  return { ok: true };
}
