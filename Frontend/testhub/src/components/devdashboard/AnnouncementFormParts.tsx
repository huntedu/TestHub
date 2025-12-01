// src/components/devdashboard/AnnouncementFormParts.tsx
import React from "react";
import { cn } from "@/lib/utils";

/** 폼 섹션 래퍼
 *  - tabIndex={-1}로 프로그래매틱 포커스 가능(에러 시 자동 스크롤 후 포커스)
 *  - scroll-mt-* 로 스티키 헤더가 있어도 보기 좋게 중앙/상단 정렬
 *  - focus-visible 시점에만 미세한 하이라이트(UX 가이드에 맞춰 은은하게)
 */
export const Field = React.forwardRef<
  HTMLDivElement,
  {
    label: string;
    hint?: string;
    trailing?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
  }
>(function Field({ label, hint, trailing, children, className }, ref) {
  return (
    <div
      ref={ref}
      // 에러 스크롤 후 포커스 받을 수 있게
      tabIndex={-1}
      // sticky 헤더 고려한 여백 + 포커스 하이라이트(연한 회색)
      className={cn(
        "mb-[16px] scroll-mt-[80px] outline-none focus-visible:ring-2 focus-visible:ring-gray-200 focus-visible:rounded-[6px]",
        className
      )}
    >
      <div className="mb-[4px] flex items-center">
        <p className="my-[6px] ml-[2px] text-body font-semibold text-black">{label}</p>
        {hint && <span className="ml-[8px] text-caption text-gray-300">{hint}</span>}
        {trailing && <div className="ml-auto">{trailing}</div>}
      </div>
      {children}
    </div>
  );
});

/** 에러 텍스트 */
export function FieldError({ message }: { message: string }) {
  return <p className="ml-[10px] mt-[6px] text-caption text-primary">{message}</p>;
}

/** 행 레이아웃 */
export function LineRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex items-center gap-[4px]", className)}>{children}</div>;
}

/** 작은 아이콘 버튼 */
export function IconButton({
  onClick,
  ariaLabel,
  children,
  className,
}: {
  onClick: () => void;
  ariaLabel: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex h-[35px] w-[35px] items-center justify-center",
        "rounded-[5px] border border-gray-300 hover:opacity-80",
        className
      )}
    >
      {children}
    </button>
  );
}

/** 시간 선택 셀렉트(정각) */
export function HourPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const hour = Number((value || "00:00").split(":")[0] || 0);
  return (
    <select
      aria-label="시간 선택"
      value={hour}
      onChange={(e) => onChange(`${String(Number(e.target.value)).padStart(2, "0")}:00`)}
      className="m-0 h-[45.5px] rounded-[5px] border border-gray-300 bg-white px-[10px] py-[8px] text-body text-black outline-none"
    >
      {Array.from({ length: 24 }, (_, h) => (
        <option key={h} value={h}>
          {String(h).padStart(2, "0")}시
        </option>
      ))}
    </select>
  );
}

/** 텍스트/텍스트에어리어 공통 토큰 */
export const INPUT_TOKEN =
  "bg-white border border-gray-300 rounded-[5px] px-4 py-3 outline-none placeholder:text-gray-700 text-gray-900 text-body";
