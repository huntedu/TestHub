// src/pages/devdashboard/DevDashBoard.tsx
// 최초 분기 페이지: minId 방어 로직 추가

import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { useProjectStore } from "@/store/useProjectStore";
import { PATH } from "@/app/path";

export default function DevDashBoardPage() {
  const navigate = useNavigate();
  const { items, status, errorMessage, loadProjects, getMinProjectId, loaded } = useProjectStore();
  const navigatedRef = useRef(false);

  useEffect(() => {
    // console.log("[PAGE:DB] mount -> loadProjects()");
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    // console.log("[PAGE:DB] redirect-check", { loaded, status, itemsLen: items.length });
    if (navigatedRef.current) return;
    if (!loaded) return;
    if (status !== "success") return;
    if (items.length === 0) return;

    const minId = getMinProjectId();
    // NaN/null 방어
    if (minId == null || !Number.isFinite(minId)) {
      // console.warn(
      //   "[PAGE:DB] skip navigate: invalid minId =",
      //   minId,
      //   "ids=",
      //   items.map((p) => p.id),
      // );
      return;
    }

    // console.log("[PAGE:DB] navigate to minId", minId);
    navigatedRef.current = true;
    navigate(PATH.devdashboard.project(String(minId)), { replace: true });
  }, [loaded, status, items, getMinProjectId, navigate]);

  const isInitialLoading = !loaded || status === "idle" || status === "loading";

  if (isInitialLoading) {
    return (
      <main className="flex min-h-full items-center justify-center bg-white">
        <div className="p-6 text-body text-gray-700">불러오는 중...</div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="flex min-h-full items-center justify-center bg-white">
        <div className="flex flex-col items-center px-[24px] text-center">
          <AlertCircle className="mb-[4px] h-12 w-12 text-primary" strokeWidth={2.5} />
          <h1 className="text-title text-gray-900">프로젝트 목록을 불러오지 못했습니다.</h1>
          <p className="mt-[0px] text-body text-gray-700">{errorMessage}</p>
        </div>
      </main>
    );
  }

  // loaded === true && status === "success" && items.length === 0 인 상황에서만 도달
  return (
    <main className="flex min-h-full items-center justify-center bg-white">
      <div className="flex flex-col items-center px-[24px] text-center gap-3">
        <AlertCircle className="mb-[4px] h-12 w-12 text-gray-900" strokeWidth={2.5} />
        <h1 className="text-title text-gray-900">프로젝트가 아직 없습니다.</h1>
        <p className="mt-[0px] text-body text-gray-700">
          좌측 ‘프로젝트 생성’ 버튼을 통해
          <br />
          첫 프로젝트를 생성해보세요 !
        </p>
      </div>
    </main>
  );
}
