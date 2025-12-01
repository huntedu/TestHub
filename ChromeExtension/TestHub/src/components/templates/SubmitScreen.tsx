//src/components/templates/SubScreen.tsx
import { motion } from "framer-motion";
import TextButton from "@/components/common/TextButton";
import logo from "@/assets/TestHub.svg"
import { useState, useEffect } from "react";

type Props = {
  onRestart?: () => void; // 다시 테스트 시작 등 후속 액션을 위해 남겨둠
};

export default function SubmitScreen({ onRestart }: Props) {
  const [title, setTitle] = useState("AI4OSE 서비스 테스트");

  useEffect(() => {
    const fetchTitle = async () => {
      // 확장 프로그램 환경인지, API가 존재하는지 확인
      if (chrome?.storage?.session) {
        try {
          const data = await chrome.storage.session.get(["announcementTitle"]);
          if (data.announcementTitle) {
            setTitle(data.announcementTitle); // 스토리지에 값이 있으면 state 업데이트
          }
        } catch (error) {
          // console.error("announcementTitle을 가져오는 중 오류 발생:", error);
        }
      }
    };

    fetchTitle();
  }, []);

  return (
    <div className="flex flex-col h-full bg-gray-100">
      {/* 헤더 */}
      <header className="flex justify-center h-[64px] border-b border-gray-300">
        <img src={logo} alt="Testhub logo" className = "w-[120px] h-auto" />
      </header>

      {/* 메인 콘텐츠 */}
      <main className="flex-1 flex flex-col items-center justify-center px-[36px]">
        <motion.div
          initial={{ opacity: 0, y: 30 }} // 처음: 약간 위쪽 + 투명
          animate={{ opacity: 1, y: 0 }}   // 애니메이션: 원위치 + 나타남
          transition={{
            duration: 0.6,                  // 부드럽게 (0.6초)
            ease: "easeOut",
          }}
          className="bg-white border border-gray-300 rounded-[8px] shadow-sm p-[24px] w-full max-w-[340px] text-center box-border"
        >
          <h2 className="text-body font-semibold text-gray-900 mb-[12px]">
            {title}
          </h2>
          <p className="text-body text-gray-900 leading-relaxed">
            테스트가 완료되었습니다.
            <br />
            참여해 주셔서 감사합니다.
          </p>
        </motion.div>
      </main>

      {/* 푸터 */}
      <footer className="border-t border-gray-300 p-[20px] flex justify-center">
        <TextButton
          label="테스트 종료"
          variant="primary"
          className="!w-full h-[48px] rounded-[8px] text-body font-semibold"
          onClick={onRestart}
        />
      </footer>
    </div>
  );
}

