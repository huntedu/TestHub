//src/components/common/FloatingcapFinButton.tsx
import { useState, useEffect } from "react";

export default function FloatingCapFinButton({ onCapture }: { onCapture: () => void }) {
  const [position, setPosition] = useState({ x: window.innerWidth - 120, y: window.innerHeight - 100 });
  const [dragging, setDragging] = useState(false);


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
      <div className="flex gap-2 items-center"> {/* 가로로 나열되는 레이아웃, 간격을 늘려서 배치 */}
        {/* 캡처하기 버튼 */}
        <button
          onClick={onCapture}
          className="px-4 py-2 rounded-md bg-primary text-white font-semibold shadow-md hover:brightness-105 active:scale-95 transition-all select-none "
        >
          캡처 하기
        </button>

        {/* 테스트 완료 버튼 */}
        <button
         onClick={() => {}}
          className="px-4 py-2 rounded-md bg-white text-primary border border-primary font-semibold shadow-md hover:brightness-105 active:scale-95 transition-all select-none"
        >
          테스트 완료 
        </button>
      </div>
    </div>
  );
}
