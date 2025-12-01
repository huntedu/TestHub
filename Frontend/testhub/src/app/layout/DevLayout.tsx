// src/app/layout/DevLayout.tsx
import { Outlet } from "react-router-dom";
import DevSidebar from "@/components/common/DevSidebar";
import { useLoadingStore } from "@/store/useLoadingStore";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

export default function DevLayout() {
  const { isLoading, message } = useLoadingStore();
  
  return (
    <div className="flex h-[100dvh]">
      <DevSidebar />
      <main className="relative flex-1 overflow-y-auto bg-gray-100">
        <Outlet />
        {isLoading && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-50">
            <LoadingSpinner label={message ?? "불러오는 중..."} />
          </div>
        )}
      </main>
    </div>
  );
}
