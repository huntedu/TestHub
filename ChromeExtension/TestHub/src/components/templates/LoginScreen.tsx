import { useState } from "react";
import { InputBar } from "@/components/common/InputBar";
import TextButton from "@/components/common/TextButton";
import logo from "@/assets/TestHub.svg";
import { loginUser, googleLogin } from "@/lib/userApi"; 

type Props = { onNext?: () => void };

export default function LoginScreen({ onNext }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // 수정된 부분: 실제 API 호출
  const handleLogin = async () => {
    if (!email || !password) {
      alert("이메일과 비밀번호를 입력해주세요.");
      return;
    }

    try {
      await loginUser(email, password);

      onNext?.(); // 로그인 성공 시 다음 단계 이동
    } catch (err) {
      alert("로그인에 실패했습니다. 다시 시도해주세요.");
      // console.error(err);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await googleLogin();
      onNext?.();

    } catch (err: any) {
      const errorMessage = err.message || '알 수 없는 오류가 발생했습니다.';
      if (errorMessage !== 'Google 인증에 실패했습니다.' && errorMessage !== 'User cancelled the flow') {
        // 사용자가 의도적으로 닫은 것 외의 실제 오류만 alert
        alert(`Google 로그인에 실패했습니다: ${errorMessage}`);
      }
      // console.error(err);
    }
  }

  return (
    <div className="flex h-full flex-col bg-gray-100">
      {/* 헤더 */}
      <header className="flex justify-center h-[64px] border-b border-gray-300">
        <img src={logo} alt="Testhub logo" className="w-[120px] h-auto" />
      </header>

      {/* 본문 */}
      <main className="flex-1 px-[36px] flex flex-col mt-6 justify-center">
        <div className="max-w-full">
          <h2 className="text-title text-gray-900 mb-[20px]">
            로그인을 해주세요
          </h2>

          {/* 이메일 */}
          <div className="flex flex-col gap-[6px] mb-[16px]">
            <label className="text-body font-medium text-gray-900">이메일</label>
            <InputBar
              value={email}
              onChange={setEmail}
              placeholder="아이디를 입력하세요"
              borderColor="gray-300"
              className="!bg-white !rounded-[8px] shadow-sm w-full"
            />
          </div>

          {/* 비밀번호 */}
          <div className="flex flex-col gap-[6px] mb-[16px]">
            <label className="text-body font-medium text-gray-900">비밀번호</label>
            <InputBar
              value={password}
              onChange={setPassword}
              placeholder="비밀번호를 입력하세요"
              type="password"
              borderColor="gray-300"
              className="!bg-white !rounded-[8px] shadow-sm w-full"
            />
          </div>

          {/* 버튼 그룹 */}
          <div className="flex flex-col space-y-[12px] w-full mt-[48px]">
            <TextButton
              label="로그인"
              variant="primary"
              className="block !w-full max-w-full h-[48px] rounded-[8px] text-body font-semibold"
              onClick={handleLogin} //
            />
            <TextButton
              label={<span className="text-body text-gray-900">구글 로그인</span>}
              variant="white"
              className="block !w-full max-w-full h-[48px] rounded-[8px] text-body font-semibold border border-gray-300 bg-gray-100 hover:bg-gray-100"
              onClick={handleGoogleLogin}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
