// src/components/common/FloatingButton.tsx
import React from "react";
import { useState, useRef } from "react";
import botIcon from "@/assets/bot-icon.png";

type Props = {
  onClick: () => void;
};

export default function FloatingButton({ onClick }: Props) {
  const [position, setPosition] = useState({ x: 20, y: 20 }); // 초기 위치 (화면 우하단)
  const [dragging, setDragging] = useState(false);
  const offset = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
    setDragging(true);
    offset.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
    e.preventDefault();
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!dragging) return;
    setPosition({
      x: e.clientX - offset.current.x,
      y: e.clientY - offset.current.y,
    });
  };

  const handleMouseUp = () => {
    setDragging(false);
  };

  // 마우스 이벤트 등록/해제
  React.useEffect(() => {
    if (dragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    } else {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragging]);

  return (
    <button
      onMouseDown={handleMouseDown}
      onClick={onClick}
      style={{
        position: "fixed",
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 9999,
        cursor: dragging ? "grabbing" : "grab",
      }}
      className="
        w-[50px] h-[50px]
        rounded-full bg-gray shadow-lg
        flex items-center justify-center
        hover:scale-105 transition-transform
      "
    >
      <img src={botIcon} alt="bot icon" className="w-[42px] h-[42px]" />
    </button>
  );
}
