// src/components/common/ErrorVideoCard.tsx

type ErrorVideoCardProps = {
  index: number;
  total: number;
  projectId: number; 
  errorId?: number;
  videoUrl?: string;      
  imageUrl?: string;  
  description: string; //에러 설명
};

const BASE_URL = import.meta.env.VITE_WAS_URL?.replace('/api', '') || '';


export function ErrorVideoCard({
  index,
  total,
  videoUrl,
  imageUrl,
  description
}: ErrorVideoCardProps) {
  const thumbnailUrl = imageUrl ? `${BASE_URL}${imageUrl}` : undefined;

  return (
    <div className="w-full bg-white">
      {/* 헤더 */}
      <div className="pl-6 pr-6 py-4 border-b border-gray-300 flex items-center justify-between">
        <span className="text-[18px] font-semibold text-gray-900">
          발견된 에러 영상
        </span>
            <div className="flex items-center gap-3">   
              
              <div className="px-3 py-1 rounded-full border border-[#E4601E] text-[13px] text-[#E4601E] font-medium">
                {index + 1}/{total}
              </div>
          </div>
      </div>

      {/* 본문 */}
      <div className="p-6 flex flex-row gap-6">
        {/* 왼쪽: 비디오 영역 */}
        <div className="flex-1 min-w-0">
          <div className="border border-gray-300 rounded-[10px] overflow-hidden h-[300px] bg-gray-200 flex items-center justify-center">
            {videoUrl ? (
              <video
               src={`${BASE_URL}${videoUrl}`}
               poster={thumbnailUrl}
               controls
               preload = "none"
               playsInline  
               muted
               className="w-full h-full object-contain bg-black"
             />
            ) : (
              <span className="text-gray-600 text-sm">영상이 없습니다.</span>
            )}
          </div>
        </div>

        {/* 오른쪽: 설명 + 버튼 */}
        <div className="w-[340px] shrink-0 flex flex-col">
          <div className="flex-1 border border-gray-300 rounded-[10px] p-3 bg-gray-50 text-gray-700 text-[14px] leading-relaxed">
            {description || '에러 설명이 등록되지 않았습니다.'}
          </div>
        </div>
      </div>

    </div>
  );
}
