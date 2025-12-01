import { motion } from "framer-motion";
import { useState } from "react";
import { Star } from "lucide-react";
import TextButton from "@/components/common/TextButton";
import logo from "@/assets/TestHub.svg";

type ErrorRecord = {
  comment: string;
  mediaIdx: number[];
  durations: number[];
};

type Props = {
  // TestScreen에서 수집된 데이터를 받습니다.
  files: Blob[];
  errors: ErrorRecord[];
  isSubmitting: boolean
  
  // onNext는 최종 데이터를 부모에게 "올려보내는" 함수입니다.
  onNext?: (finalData: {
    files: Blob[];
    errors: ErrorRecord[];
    overallReview: string;
    evaluationScore: number;
  }) => void;
};


export default function ReviewScreen({ files, errors, isSubmitting, onNext }: Props) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");

  const handleSubmit = () => {
    const finalData = {
      files: files,
      errors: errors,
      overallReview: comment,
      evaluationScore: rating
    };

    onNext?.(finalData);
  };

  return (
    <div className="flex flex-col h-full bg-gray-100">
      {/* 헤더 */}
      <header className="flex justify-center h-[64px] border-b border-gray-300">
        <img src={logo} alt="Testhub logo" className = "w-[120px] h-auto" />
      </header>

      {/* 본문 */}
      <main className="flex-1 flex flex-col items-center justify-center px-[36px]">
        <motion.div 
          initial={{ opacity: 0, y: 30 }} // 처음: 약간 위쪽 + 투명
            animate={{ opacity: 1, y: 0 }}   // 애니메이션: 원위치 + 나타남
            transition={{
              duration: 0.6,                  // 부드럽게 (0.6초)
              ease: "easeOut",
            }}
          className="bg-white border border-gray-300 rounded-[8px] shadow-sm p-[24px] w-full max-w-[340px] text-center box-border">
          <h2 className="text-body font-semibold text-gray-900 mb-[12px]">
            서비스에 대한 총평을 남겨주세요
          </h2>

          {/* 별점 */}
          <div className="flex justify-center mb-[20px]">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                onClick={() => setRating(i)}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(0)}
                className={`w-[24px] h-[24px] cursor-pointer transition-colors ${
                  i <= (hover || rating)
                    ? "fill-[#F4511E] text-[#F4511E]"
                    : "text-gray-300"
                }`}
                strokeWidth={1.6}
              />
            ))}
          </div>

          {/* 텍스트 영역 */}
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="의견을 자유롭게 남겨주세요"
            className="
              block
              w-full
              h-[100px]
              border border-gray-300
              rounded-[8px]
              bg-gray-100
              text-body text-gray-900
              p-[10px]
              outline-none
              focus:border-primary
              resize-none
              box-border
              mt-[8px]
            "
          />
        </motion.div>
      </main>

      {/* 푸터 */}
      <footer className="border-t border-gray-300 p-[20px] flex justify-center">
        <TextButton
          label={
            isSubmitting ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full"></div>
                제출 중...
              </div>
            ) : (
              "제출"
            )
          }
          variant="primary"
          disabled={isSubmitting}
          className={`!w-full h-[48px] rounded-[8px] text-body font-semibold
            ${isSubmitting ? "!bg-gray-300 cursor-not-allowed !border-gray-300" : ""}
            `}
          onClick={handleSubmit}
        />
      </footer>
    </div>
  );
}
