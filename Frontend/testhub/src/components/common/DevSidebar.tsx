// src/components/common/DevSidebar.tsx
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Folder, PlusCircle, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import logo from "@/assets/TestHub.svg";
import IconTextButton from "@/components/common/IconTextButton";
import { PATH } from "@/app/path";
import { useProjectStore } from "@/store/useProjectStore";
import { api } from "@/api/client";
import { clearAuthToken } from "@/utils/jwt";

export default function DevSidebar() {
  const navigate = useNavigate();

  const {
    items,
    status,
    errorMessage,
    addProject,
    selectProject,
    loaded,
    reset,
  } = useProjectStore();

  const [isAdding, setIsAdding] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");

  const location = useLocation();

  useEffect(() => {
    const m = location.pathname.match(/\/devdashboard\/(\d+)/);
    if (m) {
      const id = Number(m[1]);
      if (Number.isFinite(id)) selectProject(id);
    }
  }, [location.pathname, selectProject]);

  const handleLogout = () => {
    clearAuthToken();
    delete api.defaults.headers.common["Authorization"];
    reset();
    navigate(PATH.landing.login);
  };

  const handleAddProjectClick = () => {
    setIsAdding(true);
    setNewProjectName("");
  };

  const safelyFinishInput = () => {
    setNewProjectName("");
    setIsAdding(false);
    setIsSubmitting(false);
    confirmOnceRef.current = false;
  };

  // Enter/Blur 동시 호출 방지용 가드
  const confirmOnceRef = useRef(false);

  const handleAddProjectConfirm = async () => {
    if (confirmOnceRef.current) return;
    confirmOnceRef.current = true;

    if (!isAdding || isSubmitting) return;
    const trimmed = newProjectName.trim();
    if (!trimmed) {
      safelyFinishInput();
      return;
    }

    try {
      setIsSubmitting(true);
      const newId = await addProject(trimmed);
      selectProject(newId);
      navigate(toProjectPath(newId), { replace: true });
    } finally {
      safelyFinishInput();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") void handleAddProjectConfirm();
    if (e.key === "Escape") safelyFinishInput();
  };

  const toProjectPath = (id: number) => {
    if (!Number.isFinite(id)) return "";
    return PATH.devdashboard.project(String(id));
  };

  return (
    <aside
      className="flex h-full flex-col overflow-hidden border-r border-gray-300 bg-white text-gray-900"
      style={{ width: "250px" }}
    >
      {/* 상단: 로고 + 프로젝트 헤더 + 리스트 */}
      <div className="flex flex-1 flex-col px-[28px] pt-[35px] pb-[24px]">
        <div className="mb-[28px] flex items-start">
          <img src={logo} alt="TestHub Logo" className="h-auto w-[160px] -ml-[8px]" />
        </div>

        {/* 프로젝트 영역 전체: 남은 높이를 차지 */}
        <div className="flex flex-1 min-h-0 flex-col">
          <div className="ml-1 mb-[16px] flex items-center justify-between">
            <span className="text-body font-semibold tracking-wide text-black">
              프로젝트
            </span>
            <IconTextButton
              variant="primary"
              onClick={handleAddProjectClick}
              className="text-caption hover:opacity-90 active:opacity-80"
              icon={<PlusCircle className="h-[12px] w-[12px]" />}
              label="프로젝트 생성"
            />
          </div>

          {/* 리스트: 이 영역만 세로 스크롤 */}
          <div className="m-0 flex max-h-[500px] flex-col gap-[2px] p-0 overflow-y-auto">
            {status === "error" && (
              <div className="px-2 py-1 text-caption text-primary">
                {errorMessage}
              </div>
            )}

            {loaded &&
              status === "success" &&
              items.map(({ id, title }) => {
                const to = toProjectPath(id);
                if (!to) return null;

                return (
                  <NavLink
                    key={id}
                    to={to}
                    className={({ isActive }) =>
                      cn(
                        "flex select-none items-center gap-[8px] rounded-md py-[7px] pl-0 pr-3 text-[15px] no-underline transition-colors",
                        isActive
                          ? "bg-gray-100 text-primary font-semibold"
                          : "text-gray-900 hover:bg-gray-100/70",
                      )
                    }
                  >
                    <Folder className="h-[18px] w-[18px]" strokeWidth={1.8} />
                    <span className="leading-none">{title}</span>
                  </NavLink>
                );
              })}

            {isAdding && (
              <div className="flex items-center gap-[8px] py-[7px] pl-0 pr-3">
                <Folder className="h-[18px] w-[18px]" strokeWidth={1.8} />
                <input
                  autoFocus
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onBlur={handleAddProjectConfirm}
                  placeholder="프로젝트명 입력"
                  disabled={isSubmitting}
                  className={cn(
                    "w-full border-b border-gray-300 bg-transparent text-[14px] outline-none transition-colors focus:border-primary",
                    isSubmitting && "cursor-not-allowed opacity-60",
                  )}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 하단: 로그아웃 */}
      <div className="border-t border-gray-300 pb-[20px] pl-[23px] pr-[28px] pt-[20px]">
        <div className="space-y-[18px]">
          <button
            type="button"
            onClick={handleLogout}
            className="ml-[1px] flex items-center gap-[10px] border-0 bg-transparent p-0 text-[15px] text-gray-900 no-underline transition-colors hover:text-primary"
          >
            <LogOut className="h-[18px] w-[18px]" strokeWidth={1.6} />
            <span className="leading-none">로그아웃</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
