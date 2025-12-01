// src/components/templates/IntroScreen.tsx
import { useState } from "react";
import TextButton from "@/components/common/TextButton";
import logo from "@/assets/TestHub.svg";
import { checkPermission } from "@/lib/userApi";
import { Eye, EyeOff } from "lucide-react";

type Props = {
  onNext?: (data: string) => void;
  onGoLogin?: () => void; // 권한 없을 때 로그인 화면으로 되돌리기
};

export default function IntroScreen({ onNext, onGoLogin }: Props) {
  const [secretKey, setSecretKey] = useState("");
  const [showSecretKey, setShowSecretKey] = useState(false);
  const handleStart = async () => {
    try {
      const key = secretKey;
      const ret = await checkPermission(key);

      if (!ret) {
        alert("서버와 통신 중 오류가 발생했습니다.");
        onGoLogin?.();
        return;
      }
      
      if (!ret.permission.check) {
        alert("테스트에 참여 권한이 없습니다.\n올바른 페이지에서 정확한 코드를 입력했는지 확인해주세요.");
        return;
      }

      if (!ret.url) {
        alert("테스트 정보를 불러오는 데 실패했습니다. (URL 정보 없음)");
        onGoLogin?.();
        return;
      }
      
      await chrome.storage.session.set({ secretKey: key });
      await chrome.storage.session.set({ announcementTitle: ret.permission.announcementTitle });
      
      onNext?.(ret.url);
    } catch (error) {
      // console.error(error);
      alert("서버 통신 중 오류가 발생했습니다.");
      onGoLogin?.();
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-100">
      {/* 헤더 */}
      <header className="flex justify-center h-[64px] border-b border-gray-300">
        <img src={logo} alt="Testhub logo" className="w-[120px] h-auto" />
      </header>

     <main className="flex-1 flex flex-col justify-center items-center px-[20px]">
        {/* 유의사항 카드 */}
        <div className="bg-white border border-gray-300 rounded-[10px] shadow-sm p-[24px] w-full max-w-[340px] mb-[40px] text-left">
          <h3 className="text-body font-semibold text-gray-900 text-center mb-[16px]">
            유의사항
          </h3>
          <ul className="text-body text-gray-700 list-disc list-outside pl-0 space-y-[6px] break-keep">
            <li>실제 서비스와 유사한 환경이지만, 일부 기능은 테스트용으로 제한될 수 있습니다.</li>
            <li>페이지 새로고침(F5) 또는 뒤로가기 버튼을 누를 경우 진행 내용이 초기화됩니다.</li>
            <li>버그, 오류, 이해가 어려운 부분이 있을 경우 자유롭게 피드백란에 적어주세요.</li>
            <li>테스트 중 수집되는 데이터(행동 로그, 응답 내용)는 익명 처리되며, 개발 및 개선 목적으로만 사용됩니다.</li>
          </ul>
        </div>

        {/* 입력창 + 버튼 그룹 (레이아웃만 변경) */}
        <div className="flex flex-col space-y-[12px] w-full max-w-[340px]">
          {/* 시크릿 코드 입력창 */}
          <div className="relative">
            <label htmlFor="secretKey" className="sr-only">
              Secret Key
            </label>
            <input
              id="secretKey"
              type={showSecretKey ? "text" : "password"}
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              placeholder="시크릿 코드를 입력해주세요."
              className="w-full h-[48px] px-[16px] py-[12px] border border-gray-300 rounded-[8px] bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10 text-base"
            />
            <button
              type="button"
              onClick={() => setShowSecretKey(!showSecretKey)}
              className="absolute inset-y-0 right-0 flex items-center justify-center w-10 h-full text-gray-500 hover:text-gray-700"
              aria-label={showSecretKey ? "Hide key" : "Show key"}
            >
              {showSecretKey ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* 테스트 시작 버튼 */}
          <TextButton
            label="테스트 시작"
            variant="primary"
            className="!w-full h-[48px] rounded-[8px] text-body font-semibold"
            onClick={handleStart}
          />
        </div>
      </main>
    </div>
  );
}
