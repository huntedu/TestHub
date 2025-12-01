import { useState, useEffect } from "react";
import { Pause, Play } from "lucide-react";

export default function FloatingCaptureStopButton({ onCapture }: { onCapture: () => void }) {
  const [position, setPosition] = useState({ x: window.innerWidth - 120, y: window.innerHeight - 100 });
  const [dragging, setDragging] = useState(false);

  const [status, setStatus] = useState("initializing");

  const handleMouseDown = () => setDragging(true);
  const handleMouseUp = () => setDragging(false);

  const handleMouseMove = (e: MouseEvent) => {
    if (!dragging) return;
    setPosition({ x: e.clientX - 40, y: e.clientY - 20 });
  };

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragging]);

  const handlePauseResume = () => {
    // 일시정지/재개 상태 변경
    if (status === "recording") {
      setStatus("paused");
    } else if (status === "paused") {
      setStatus("recording");
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 9999,
        cursor: dragging ? "grabbing" : "grab",
        padding: "12px",
        backgroundColor: "bg-gray",
        borderRadius: "8px",
        boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.1)",
      }}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      <div className="flex gap-2 items-center">
        {/* 캡처하기 버튼 */}
        <button
          onClick={onCapture}
          className="px-3 py-1 rounded-md bg-primary text-white font-semibold shadow-md hover:brightness-105 active:scale-95 transition-all select-none"
        >
          캡처 하기
        </button>

        {/* 일시정지/재개 버튼 */}
        <button
          onClick={handlePauseResume}
          className={`flex items-center justify-center w-[36px] h-[36px] rounded-full 
            ${status === "paused" ? "bg-[#F4511E]/80" : "bg-gray-900"} 
            transition-all shadow-sm`}
        >
          {status === "paused" ? (
            <Play className="w-[18px] h-[18px] text-white" />
          ) : (
            <Pause className="w-[18px] h-[18px] text-white" />
          )}
        </button>
      </div>
    </div>
  );
}
