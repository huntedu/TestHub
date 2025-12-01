import { useState, useEffect } from "react";

export default function FloatingCaptureButton({ onCapture }: { onCapture: () => void }) {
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
        padding: "12px", // 박스 크기 조절
        backgroundColor: "bg-gray", // 배경색
        borderRadius: "8px", // 테두리 둥글게
        boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.1)", // 그림자 효과
      }}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      <button
        onClick={onCapture}
        className="px-3 py-1 rounded-md bg-primary text-white font-semibold shadow-md hover:brightness-105 active:scale-95 transition-all select-none"
      >
        캡처 하기
      </button>
    </div>
  );
}
