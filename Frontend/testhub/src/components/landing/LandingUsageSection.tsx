import { useState } from "react"
import TextButton from '@/components/common/TextButton';

import testinfo from '@/assets/guide/testinfo.png';
import announcement from '@/assets/guide/announcement.png';
import report_ai from '@/assets/guide/report_ai.png';
import reporting from '@/assets/guide/reporting.png';
import list from '@/assets/guide/list.png';
import chromex from '@/assets/guide/chromex.png';

export default function LandingUsageSection() {
  const [activeTab, setActiveTab] = useState("tester")
  const [_activeSubTab, setActiveSubTab] = useState("steps")

  const developerSteps = [
    {
      number: "1",
      title: "프로젝트 등록",
      description: "서비스명, 이미지, 테스트 기간, 보상을 입력하여 프로젝트를 등록합니다.",
      image: testinfo,
    },
    {
      number: "2",
      title: "테스터 모집",
      description: "공개된 테스트 공고를 통해 적합한 테스터들을 모집합니다.",
      image: announcement,
    },
    {
      number: "3",
      title: "결과 확인",
      description: "유저별 리포트 및 오류 데이터가 자동으로 수집되어 정리됩니다.",
      image: report_ai,
    },
  ]

  const testerSteps = [
    {
      number: "1",
      title: "회원가입 및 확장 프로그램 설치",
      description: "계정을 생성하고 확장 프로그램만 설치하면 테스트 준비가 완료됩니다.",
      hasButton: true,
      image: chromex,
    },
    {
      number: "2",
      title: "테스트 신청",
      description: "테스트 공고 목록에서 원하는 테스트를 골라 신청할 수 있습니다.",
      image: list,
    },
    {
      number: "3",
      title: "테스트 진행",
      description: "안내에 따라 테스트를 진행하면 화면 녹화가 자동으로 기록되고, 코멘트를 남길 수 있어요.",
      image: reporting,
    },
  ]

  const steps = (activeTab === "developer"
    ? developerSteps
    : testerSteps) as ({
      number: string;
      title: string;
      description: string;
      hasButton?: boolean;
      image: string | null;
    })[];

  return (
    <section className="py-12 bg-white min-h-screen flex flex-col justify-center">
      <div className="max-w-7xl mx-auto px-8 w-full flex-1 flex flex-col">
        <div className="text-center mb-8">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">사용 방법</h2>
          <p className="text-gray-600 text-sm md:text-base">개발자와 테스터 각각의 사용 방법을 확인해보세요</p>
        </div>

        {/* Main Tabs */}
        <div className="flex gap-0 mb-6 border-b border-gray-300">
          <button
            onClick={() => {
              setActiveTab("tester")
              setActiveSubTab("steps")
            }}
            className={`flex-1 py-3 font-semibold text-center transition text-sm md:text-base ${activeTab === "tester" ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-600 hover:text-gray-900"}`}
          >
            테스터
          </button>

          <button
            onClick={() => {
              setActiveTab("developer")
              setActiveSubTab("steps")
            }}
            className={`flex-1 py-3 font-semibold text-center transition text-sm md:text-base ${activeTab === "developer" ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-600 hover:text-gray-900"}`}
          >
            개발자
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col min-h-[600px]">

          {/*예시 영상 기능 삭제 → steps만 렌더링 */}
          <div className="space-y-8 overflow-y-auto">
            {steps.map((step, idx) => (
              <div key={idx} className="flex flex-col md:flex-row items-start md:items-center gap-6">

                {/* ===================== 짝수 idx ===================== */}
                {idx % 2 === 0 ? (
                  <>
                    {/* ---- 텍스트 (왼쪽) ---- */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-orange-500 text-white rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-base">
                          {step.number}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-semibold text-gray-900 mb-2">{step.title}</h3>
                          <p className="text-gray-600 text-sm leading-relaxed">{step.description}</p>

                          {step.hasButton && (
                            <TextButton
                              className="mt-3 bg-orange-500 hover:bg-orange-600 text-white text-sm px-4 py-2"
                              label='확장 프로그램 설치'
                              variant='primary'
                              onClick={() => window.location.href = 'https://chromewebstore.google.com/detail/testhub/mnnkifbeepcfooohbfocpdcdenpmgklc'}
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* ---- 이미지 (오른쪽) ---- */}
                    <div className="flex-1 min-w-0">
                      <div className="w-full h-40 md:h-48 bg-gray-100 rounded-lg border border-gray-200 overflow-hidden flex items-center justify-center">
                        {step.image ? (
                          <img src={step.image} alt={step.title} className="w-full h-full object-contain" />
                        ) : (
                          <p className="text-gray-400 text-sm">이미지가 없습니다</p>
                        )}
                      </div>
                    </div>
                  </>

                ) : (

                /* ===================== 홀수 idx ===================== */
                  <>
                    {/* ---- 이미지 (왼쪽) ---- */}
                    <div className="flex-1 min-w-0 order-2 md:order-1">
                      <div className="w-full h-40 md:h-48 bg-gray-100 rounded-lg border border-gray-200 overflow-hidden flex items-center justify-center">
                        {step.image ? (
                          <img src={step.image} alt={step.title} className="w-full h-full object-contain" />
                        ) : (
                          <p className="text-gray-400 text-sm">이미지가 없습니다</p>
                        )}
                      </div>
                    </div>

                    {/* ---- 텍스트 (오른쪽) ---- */}
                    <div className="flex-1 min-w-0 order-1 md:order-2">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-orange-500 text-white rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-base">
                          {step.number}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-semibold text-gray-900 mb-2">{step.title}</h3>
                          <p className="text-gray-600 text-sm leading-relaxed">{step.description}</p>
                        </div>
                      </div>
                    </div>
                  </>
                )}

              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
