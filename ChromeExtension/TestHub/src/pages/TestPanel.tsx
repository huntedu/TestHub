import { useState, useEffect } from "react";
import LoginScreen from "@/components/templates/LoginScreen";
import IntroScreen from "@/components/templates/IntroScreen";
import TestScreen from "@/components/templates/TestScreen";
import ReviewScreen from "@/components/templates/ReviewScreen";
import SubmitScreen from "@/components/templates/SubmitScreen";
import {apiRequest, getActivePageDomain} from "@/lib/utils"
type Step = "login" | "intro" | "test" | "review" | "submit";

type ErrorRecord = {
  comment: string;
  mediaIdx: number[];
  durations: number[];
};

type TestData = {
  files: Blob[];
  errors: ErrorRecord[];
};

type FinalData = TestData & {
  overallReview: string;
  evaluationScore: number;
};

export default function TestPanel() {
  // 첫 진입 화면은 'login'
  const [step, setStep] = useState<Step>("login");

  const [testData, setTestData] = useState<TestData | null>(null);

  const [testDomain, setTestDomain] = useState<string | null>(null);

  const [isDomainMatching, setIsDomainMatching] = useState(true);
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
  const checkActiveTabDomain = async () => {
    if (!testDomain || step !== 'test') {
      setIsDomainMatching(true);
      return;
    }

    const currentDomain = await getActivePageDomain();
    const isMatching = currentDomain === testDomain;
    setIsDomainMatching(isMatching);

  };

  const handleTabActivated = (_activeInfo: chrome.tabs.OnActivatedInfo) => {
    checkActiveTabDomain();
  };

  const handleTabUpdated = (
    _tabId: number,
    changeInfo: chrome.tabs.OnUpdatedInfo,
    tab: chrome.tabs.Tab
  ) => {

    // 1. status가 'complete'가 아니면 URL 관련 로직을 실행하지 않습니다.
    // 2. 'complete' 상태에서는 tab.url이 항상 최신 URL을 보장합니다.
    if (changeInfo.status === 'complete' && tab.url) {
      
      // 'complete' 상태가 되면 changeInfo.url을 쓸 필요 없이
      // tab.url을 신뢰하고 사용할 수 있습니다.
      const urlStr = tab.url; 
      if (!urlStr) return;

      try {
        const url = new URL(urlStr);
        if (url.protocol !== "http:" && url.protocol !== "https:") {
          // console.warn('유효하지 않은 프로토콜(onUpdated):', url.protocol);
          return;
        }

        const currentDomain = url.hostname;
        const isMatching = currentDomain === testDomain;

        setIsDomainMatching(
          !testDomain || step !== 'test' ? true : isMatching
        );
      } catch (e) {
        // console.error("onUpdated URL 파싱 실패:", urlStr, e);
      }
    }
    // 'loading' 상태이거나 'title', 'favicon' 등 다른 변경 시에는
    // URL 검사 로직을 건너뜁니다.
  };

  chrome.tabs.onActivated.addListener(handleTabActivated);
  chrome.tabs.onUpdated.addListener(handleTabUpdated);

  return () => {
    chrome.tabs.onActivated.removeListener(handleTabActivated);
    chrome.tabs.onUpdated.removeListener(handleTabUpdated);
  };
}, [step, testDomain]);

  const goNext = (next: Step) => setStep(next);

  const handleIntroNext = (data: string) => {
    setTestDomain(data); // 3. 테스트 도메인 설정
    goNext("test");
  };

  const handleTestComplete = (data: TestData) => {
    setTestData(data);
    goNext("review");
  };

  const getExtensionFromType = (type:string) => {
    if (type === 'image/png') {
      return '.png';
    }
    if (type.startsWith('video/webm')) {
      return '.webm';
    }
    return '.bin';
  };
  
  const handleReviewSubmit = async (finalData: FinalData) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const data = await chrome.storage.session.get(['secretKey']);
      const secretKey = data.secretKey;
      const formData = new FormData();
      const metadata = {
        secretKey: secretKey,
        overallReview: finalData.overallReview,
        evaluationScore: finalData.evaluationScore,
        errors: finalData.errors,
      }
      const jsonBlob = new Blob(
        [ JSON.stringify(metadata) ],
        { type: 'application/json' }
      );

      formData.append('payload', jsonBlob);

      finalData.files.forEach((file, index) => {
        const ext = getExtensionFromType(file.type);
        formData.append('files', file, `file${index}${ext}`);
      });
      apiRequest('POST', '/api/auth/report', formData)    
      goNext("submit");
    } catch (error) {
    } finally {
        setIsSubmitting(false); 
    }
  };

  return (
    <div className="w-full h-screen bg-gray-100 overflow-hidden">
      <div className="w-full h-full px-4 py-4 bg-gray-100 rounded-lg border border-gray-300 flex items-center justify-center">
        <div
          className="
            w-[360px] mx-auto
            flex flex-col
            relative
            h-full
          "
        >
          {!isDomainMatching && (
            <div className="absolute inset-0 bg-gray-800 bg-opacity-70 flex flex-col items-center justify-center z-50 rounded-lg text-white text-center p-4">
              <span className="text-3xl mb-2">⚠️</span>
              <h3 className="text-lg font-bold mb-1">일시 중지됨</h3>
              <p className="text-sm">
                테스트가 지정된 페이지가 아닙니다.
                <br />
                원래의 테스트 탭으로 돌아가 주세요.
              </p>
            </div>
          )}

          {/* 로그인 화면 */}
          {step === "login" && <LoginScreen onNext={() => goNext("intro")} />}

          {/* 이후 단계 */}
          {step === "intro" && (
            <IntroScreen onNext={handleIntroNext} onGoLogin={() => goNext("login")} /> //권한 없을 시 
          )}
          {step === "test" && (
            <TestScreen onNext={handleTestComplete} isDomainMatching={isDomainMatching} />
          )}
          {step === "review" && testData && (
            <ReviewScreen 
              files={testData.files}
              errors={testData.errors}
              onNext={handleReviewSubmit} 
              isSubmitting={isSubmitting}
            />
          )}

          {step === "submit" && <SubmitScreen onRestart={() => goNext("login")} />}
        </div>
      </div>
    </div>
  );
}
