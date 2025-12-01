import React, { useEffect, useRef, useState } from "react";
import { Crop, MapPin, Hand, RotateCcw, Trash2, Maximize2 } from "lucide-react";

const PIN_RADIUS = 9; // device-independent display radius (px in canvas space)
const PIN_COLOR = "#2563EB"; // Tailwind blue-600
const PIN_TEXT_COLOR = "#FFFFFF";
const CROP_STROKE = "#22C55E"; // Tailwind green-500

// Types
export type ImageEditorProps = {
  src: string; // data URL or image URL
  onSave: (blob: Blob, dataUrl: string) => void;
  onClose: () => void;
};

type Pin = {
  id: string;
  x: number; // in image coordinates
  y: number; // in image coordinates
  label: string; // "1", "2", ...
};

// Helper: load HTMLImageElement from src
async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Helper: create blob & dataURL from canvas
async function canvasToBlobAndDataURL(canvas: HTMLCanvasElement): Promise<{ blob: Blob; dataUrl: string }>{
  const blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b || new Blob()), "image/png"));
  const dataUrl = canvas.toDataURL("image/png");
  return { blob, dataUrl };
}

export default function ImageEditor({ src, onSave, onClose }: ImageEditorProps) {
  // Base image
  const [img, setImg] = useState<HTMLImageElement | null>(null);

  // Tools & state
  type Tool = "crop" | "pin" | "hand";
  const [tool, setTool] = useState<Tool>("crop");
  const [pins, setPins] = useState<Pin[]>([]);
  const [activePinId, setActivePinId] = useState<string | null>(null);

  // Crop rect in image coords: x,y,w,h  (undefined means no crop yet)
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  // View transforms (pan/zoom)
  const [zoom, setZoom] = useState(1); // 1 == fit initially (will be reset)
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // Canvas refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // load image
  useEffect(() => {
    let mounted = true;
    loadImage(src).then((image) => {
      if (!mounted) return;
      setImg(image);
      requestAnimationFrame(() => fitImageToContainer(image));
    });
    return () => { mounted = false; };
  }, [src]);

  // Fit image to container size
  const fitImageToContainer = (image: HTMLImageElement) => {
    const c = containerRef.current;
    if (!c) return;
    const maxW = c.clientWidth;
    const maxH = c.clientHeight;
    const scale = Math.min(maxW / image.width, maxH / image.height);
    const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
    setZoom(s);
    setPan({
      x: (maxW - image.width * s) / 2,
      y: (maxH - image.height * s) / 2,
    });
  };

  // Map from screen point to image coords
  const screenToImage = (clientX: number, clientY: number) => {
    const rect = (containerRef.current as HTMLDivElement).getBoundingClientRect();
    const x = (clientX - rect.left - pan.x) / zoom;
    const y = (clientY - rect.top - pan.y) / zoom;
    return { x, y };
  };

  // Wheel zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!img) return;
      e.preventDefault();
      const delta = -e.deltaY; // natural: wheel up zoom in
      const factor = Math.exp(delta * 0.001);
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const prevZoom = zoom;
      const nextZoom = Math.max(0.1, Math.min(8, prevZoom * factor));

      // Zoom around cursor: adjust pan so point under cursor stays put
      setPan((p) => ({
        x: cx - ((cx - p.x) * nextZoom) / prevZoom,
        y: cy - ((cy - p.y) * nextZoom) / prevZoom,
      }));
      setZoom(nextZoom);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [img, zoom]);

  // React to container resize to keep fit-to-screen behavior
  useEffect(() => {
    if (!img) return;
    const c = containerRef.current;
    if (!c) return;
    const ro = new ResizeObserver(() => fitImageToContainer(img));
    ro.observe(c);
    const onWin = () => fitImageToContainer(img);
    window.addEventListener('resize', onWin);
    return () => { ro.disconnect(); window.removeEventListener('resize', onWin); };
  }, [img]);

  // Draw base & overlay whenever state changes
  useEffect(() => {
    draw();
  }, [img, zoom, pan, pins, cropRect, activePinId]);

  const draw = () => {
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    const container = containerRef.current;
    if (!canvas || !overlay || !container || !img) return;

    const dpr = window.devicePixelRatio || 1;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // size canvases
    for (const c of [canvas, overlay]) {
      c.width = Math.floor(width * dpr);
      c.height = Math.floor(height * dpr);
      c.style.width = width + "px";
      c.style.height = height + "px";
    }

    const ctx = canvas.getContext("2d")!;
    const octx = overlay.getContext("2d")!;

    // clear
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.clearRect(0, 0, overlay.width, overlay.height);

    // base image
    ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, pan.x * dpr, pan.y * dpr);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0);

    // draw pins on overlay so they stay crisp while panning
    octx.setTransform(zoom * dpr, 0, 0, zoom * dpr, pan.x * dpr, pan.y * dpr);
    drawPins(octx, pins, activePinId);

    // draw crop rect mask on overlay (semi-transparent outside)
    if (cropRect) {
      octx.save();
      octx.beginPath();
      // Outer rect (full image area)
      octx.rect(0, 0, img.width, img.height);
      // Inner rect (crop)
      octx.rect(cropRect.x, cropRect.y, cropRect.w, cropRect.h);
      octx.fillStyle = "rgba(0,0,0,0.35)";
      octx.fill("evenodd");

      // Crop border
      octx.lineWidth = 2 / (zoom); // keep stable width regardless of zoom
      octx.strokeStyle = CROP_STROKE;
      octx.strokeRect(cropRect.x, cropRect.y, cropRect.w, cropRect.h);
      octx.restore();
    }
  };

  const drawPins = (ctx: CanvasRenderingContext2D, pins: Pin[], activeId: string | null) => {
    ctx.save();
    ctx.font = `${12 / zoom}px Inter, system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    pins.forEach((p) => {
      const r = PIN_RADIUS / zoom;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = p.id === activeId ? "#7C3AED" /* violet-600 */ : PIN_COLOR;
      ctx.fill();
      ctx.lineWidth = 2 / zoom;
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();

      // label
      ctx.fillStyle = PIN_TEXT_COLOR;
      ctx.fillText(p.label, p.x, p.y + 0.5 / zoom);
    });

    ctx.restore();
  };

  // Pointer interactions
  const isPanning = useRef(false);
  const lastPan = useRef({ x: 0, y: 0 });

  const onPointerDown: React.PointerEventHandler<HTMLCanvasElement> = (e) => {
    if (!img) return;
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);

    const { x, y } = screenToImage(e.clientX, e.clientY);

    if (tool === "hand") {
      isPanning.current = true;
      lastPan.current = { x: e.clientX, y: e.clientY };
      return;
    }

    if (tool === "crop") {
      setDragStart({ x, y });
      setCropRect({ x, y, w: 0, h: 0 });
      return;
    }

    if (tool === "pin") {
      const nextIdx = pins.length + 1;
      const id = crypto.randomUUID();
      const newPin: Pin = { id, x, y, label: String(nextIdx) };
      setPins((prev) => [...prev, newPin]);
      setActivePinId(id);
      return;
    }
  };

  const onPointerMove: React.PointerEventHandler<HTMLCanvasElement> = (e) => {
    if (!img) return;
    if (tool === "hand" && isPanning.current) {
      const dx = e.clientX - lastPan.current.x;
      const dy = e.clientY - lastPan.current.y;
      lastPan.current = { x: e.clientX, y: e.clientY };
      setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
      return;
    }

    if (tool === "crop" && dragStart) {
      const { x, y } = screenToImage(e.clientX, e.clientY);
      const w = x - dragStart.x;
      const h = y - dragStart.y;
      const rect = normalizeRect({ x: dragStart.x, y: dragStart.y, w, h });
      setCropRect(rect);
    }
  };

  const onPointerUp: React.PointerEventHandler<HTMLCanvasElement> = (e) => {
    (e.target as HTMLCanvasElement).releasePointerCapture?.(e.pointerId);
    isPanning.current = false;
    setDragStart(null);
  };

  const normalizeRect = (r: { x: number; y: number; w: number; h: number }) => {
    let { x, y, w, h } = r;
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    return { x, y, w, h };
  };

  // Toolbar actions
  const clearCrop = () => setCropRect(null);
  const clearPins = () => setPins([]);

//   const removeActivePin = () => {
//     if (!activePinId) return;
//     setPins((prev) => prev.filter((p) => p.id !== activePinId).map((p, idx) => ({ ...p, label: String(idx + 1) })));
//     setActivePinId(null);
//   };

  const exportImage = async () => {
    if (!img) return;

    // Determine output crop
    const rect = cropRect && cropRect.w > 2 && cropRect.h > 2 ? cropRect : { x: 0, y: 0, w: img.width, h: img.height };

    const out = document.createElement("canvas");
    const dpr = 1; // export at 1x of image pixels
    out.width = Math.round(rect.w * dpr);
    out.height = Math.round(rect.h * dpr);

    const ctx = out.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, out.width, out.height);

    // Draw pins transformed to crop space
    ctx.save();
    ctx.translate(-rect.x, -rect.y);
    drawPins(ctx as unknown as CanvasRenderingContext2D, pins, null);
    ctx.restore();

    const { blob, dataUrl } = await canvasToBlobAndDataURL(out);
    onSave(blob, dataUrl);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-[min(92  vw,480px)] h-[100dvh] flex flex-col shadow-2xl">
      <div className="bg-white w-full h-full flex flex-col overflow-hidden border-l">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b">
          <div className="flex items-center gap-2">
            <span className="font-semibold">사진 편집</span>
            {/* <span className="text-xs text-gray-500">드래그로 자르기 • 핀으로 표시</span> */}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-3 py-1.5 rounded-lg border hover:bg-gray-50 text-sm">닫기</button>
            <button onClick={exportImage} className="px-3 py-1.5 rounded-md bg-[#FFA94D] text-white hover:brightness-95 text-sm">저장</button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center flex-wrap gap-2 px-3 sm:px-4 py-2 border-b bg-gray-50/60">
            <ToolButton label="자르기" active={tool === "crop"} onClick={() => setTool("crop")}>
                <Crop size={16} />
            </ToolButton>
            <ToolButton label="핀" active={tool === "pin"} onClick={() => setTool("pin")}>
                <MapPin size={16} />
            </ToolButton>
            <ToolButton label="이동" active={tool === "hand"} onClick={() => setTool("hand")}>
                <Hand size={16} />
            </ToolButton>

          <div className="mx-3 h-5 w-px bg-gray-300" />

            <button
                type="button"
                aria-label="자르기 초기화"
                title="자르기 초기화"
                onClick={clearCrop}
                className="px-2 py-1 rounded-md text-xs hover:bg-white border flex items-center justify-center"
            >
                <RotateCcw size={16} />
                <span className="sr-only">자르기 초기화</span>
            </button>

            <button
                type="button"
                aria-label="핀 모두 삭제"
                title="핀 모두 삭제"
                onClick={clearPins}
                className="px-2 py-1 rounded-md text-xs hover:bg-white border flex items-center justify-center"
            >
                <Trash2 size={16} />
                <span className="sr-only">핀 모두 삭제</span>
            </button>
          {/* <button onClick={removeActivePin} className="px-2 py-1 rounded-md text-sm hover:bg-white border disabled:opacity-50" disabled={!activePinId}>선택 핀 삭제</button> */}

          <div className="ml-auto flex items-center gap-2">
            <span className="text-[10px] text-gray-500 w-12 text-right">Zoom</span>
            <input
            type="range"
            min={0.1}
            max={4}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(parseFloat(e.target.value))}
            className="w-28"
            />
            <button
            type="button"
            aria-label="맞춤"
            title="맞춤"
            className="px-2 py-1 rounded-md border text-xs flex items-center justify-center"
            onClick={() => img && fitImageToContainer(img)}
            >
            <Maximize2 size={16} />
            <span className="sr-only">맞춤</span>
            </button>
        </div>
        </div>

        {/* Canvas stage */}
        <div ref={containerRef} className="relative flex-1 bg-neutral-100">
          <canvas
            ref={canvasRef}
            className="absolute inset-0"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          />
          <canvas ref={overlayRef} className="absolute inset-0 pointer-events-none" />
        </div>

        {/* Footer hints */}
        <div className="px-4 sm:px-6 py-2 border-t text-xs text-gray-500">
          <ul className="list-disc list-inside space-y-1">
            <li>자르기: 캔버스에서 드래그하여 영역을 선택하세요. 저장 시 해당 영역만 저장됩니다.</li>
            <li>핀: 클릭하여 핀을 추가합니다. 최근 핀은 보라색으로 표시됩니다. 선택 핀 삭제로 제거할 수 있어요.</li>
            <li>이동: 휠로 확대/축소, 드래그로 이동합니다.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function ToolButton({
  active,
  onClick,
  label,            
  children,
}: {
  active?: boolean;
  onClick?: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={[
        "px-2 py-1 rounded-md text-xs border flex items-center justify-center",
        "transition-colors",
        active ? "bg-[#FFA94D] text-white border-[#FFA94D]" : "bg-white hover:bg-gray-50"
      ].join(" ")}
    >
      {children}
      {/* 시각적으로 숨긴 텍스트 (스크린리더용) */}
      <span className="sr-only">{label}</span>
    </button>
  );
}

