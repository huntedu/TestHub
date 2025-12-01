// src/components/common/ErrorVideoCarousel.tsx
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorVideoCard } from './ErrorVideoCard';

type ErrorItem = {
  errorId?: number;
  imageUrl?: string;
  videoUrl?: string;
  comment: string;
  status: string;
};

type ErrorVideoCarouselProps = {
  errors: ErrorItem[]; 
  projectId: number;  
};

export function ErrorVideoCarousel({ errors, projectId }: ErrorVideoCarouselProps) {
  const total = errors.length;
  const [current, setCurrent] = useState(0);
  const startX = useRef<number | null>(null);

  const handlePrev = (): void => setCurrent((v) => Math.max(0, v - 1));
  const handleNext = (): void => setCurrent((v) => Math.min(total - 1, v + 1));

  // 터치 스와이프 이벤트
  const handleTouchStart = (e: React.TouchEvent): void => {
    startX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent): void => {
    if (startX.current === null) return;
    const diff = e.changedTouches[0].clientX - startX.current;
    if (diff > 50) handlePrev();
    if (diff < -50) handleNext();
    startX.current = null;
  };

  return (
    <div className="relative">
      {/* 여러 개일 때만 좌우 버튼 표시 */}
      {total > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            onClick={handlePrev}
            disabled={current === 0}
            className="absolute left-[-50px] top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full border border-gray-400 bg-white hover:bg-gray-50 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={20} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleNext}
            disabled={current === total - 1}
            className="absolute right-[-50px] top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full border border-gray-400 bg-white hover:bg-gray-50 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight size={20} />
          </Button>
        </>
      )}

      {/* 슬라이드 컨테이너 */}
      <div className="overflow-hidden border border-gray-300 rounded-[10px] shadow-sm">
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="flex transition-transform duration-500 ease-in-out"
          style={{
            transform: `translateX(-${current * 100}%)`,
          }}
        >
          {errors.map((error, i) => (
            <div key={i} className="min-w-full shrink-0">
              <ErrorVideoCard
                index={i}
                total={total}
                projectId={projectId} 
                errorId={error.errorId}
                videoUrl={error.videoUrl}
                imageUrl={error.imageUrl}
                description={error.comment}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
