import type React from "react"
import { useState } from "react"
import { ChevronDown, BookOpen } from "lucide-react"
import { cn } from "@/lib/utils"
import TestInfoNavbar from '@/components/testinfo/TestInfoNavbar';
import screenshare from '@/assets/guide/screenshare.png';
import reporting from '@/assets/guide/reporting.png';
import review from '@/assets/guide/review.png';
import sample from '@/assets/guide/sample.png';
import chrome from '@/assets/guide/chrome.png';

interface AccordionItem {
  id: number
  title: string
  emoji: string
  description: string
  content: React.ReactNode
}

export default function TesterGuidePage() {
  const [openId, setOpenId] = useState<number | null>(null)

  const toggleAccordion = (id: number) => {
    setOpenId(openId === id ? null : id)
  }

  const accordionItems: AccordionItem[] = [
    {
      id: 1,
      title: "크롬 확장프로그램 설치",
      emoji: "1️⃣",
      description: "아래 링크를 통해 TestHub 확장프로그램을 설치해주세요.",
      content: (
        <div className="space-y-4 mt-4">
          <p className="text-sm text-gray-700">설치 후 브라우저 우측 상단에서 TestHub 아이콘을 확인할 수 있습니다.</p>
          <a href="https://chromewebstore.google.com/detail/testhub/mnnkifbeepcfooohbfocpdcdenpmgklc" target="_blank" rel="noopener noreferrer" className="block w-full">
            <button className="bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2.5 px-10 rounded-md transition-colors text-sm">
              TestHub 설치하기
            </button>
          </a>
          <div className="flex items-center justify-center">
           <img src={chrome} alt="크롬확장프로그램" className="max-w-[90%] rounded-md shadow-md object-contain"/>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      title: "로그인",
      emoji: "2️⃣",
      description: "TestHub 확장프로그램을 실행하고 로그인해주세요.",
      content: (
        <div className="space-y-4 mt-4">
          <p className="text-sm text-gray-700">계정이 없다면 간단히 회원가입 후 로그인할 수 있습니다.</p>
          <div className="bg-yellow-50 border border-yellow-300 rounded-md p-3 text-sm text-yellow-900">
          ⚠️ <span className="font-semibold">주의사항:</span> 반드시 <strong>테스트를 진행하는 사이트</strong>에서
          확장프로그램을 실행해주세요!
        </div>
        </div>
      ),
    },
    {
      id: 3,
      title: "화면 공유",
      emoji: "3️⃣",
      description: "테스트 중 화면 녹화를 위해 화면 공유를 진행해주세요.",
      content: (
        <div className="space-y-4 mt-4">
          <p className="text-sm text-gray-700">
            테스트 과정에서의 실제 사용 모습을 기록하여 개발자가 개선 포인트를 확인할 수 있습니다.
          </p>
          <div className="flex items-center justify-center">
           <img src={screenshare} alt="화면공유이미지" className="max-w-[90%] rounded-md shadow-md object-contain"/>
          </div>
        </div>
      ),
    },
    {
      id: 4,
      title: "리포트 작성",
      emoji: "4️⃣",
      description: "오류나 불편함을 발견했다면 화면 캡처 버튼을 클릭하세요.",
      content: (
        <div className="space-y-4 mt-4">
          <div className="space-y-3">
            <p className="text-sm text-gray-700">캡처된 화면과 함께 오류 내용을 자세히 작성해주세요.</p>
            <div className="bg-orange-50 border border-orange-200 rounded-md p-3 text-sm text-orange-900">
              <p className="font-medium">예시:</p>
              <ul className="mt-2 list-disc list-inside space-y-1">
                <li>버튼 클릭 시 반응 없음</li>
                <li>화면 깨짐</li>
                <li>로딩 시간 과다</li>
              </ul>
            </div>
          </div>
          <div className="flex items-center justify-center">
           <img src={reporting} alt="화면공유이미지" className="max-w-[90%] rounded-md shadow-md object-contain"/>
          </div>
        </div>
      ),
    },
    {
      id: 5,
      title: "서비스 총평",
      emoji: "5️⃣",
      description: "모든 테스트를 마친 뒤, 서비스에 대한 별점과 의견을 남겨주세요.",
      content: (
        <div className="space-y-4 mt-4">
          <p className="text-sm text-gray-700">총평은 서비스 품질 향상에 큰 도움이 됩니다.</p>
           <div className="flex items-center justify-center">
           <img src={review} alt="화면공유이미지" className="max-w-[90%] rounded-md shadow-md object-contain"/>
          </div>
        </div>
      ),
    },
    {
      id: 6,
      title: "리포트 제출",
      emoji: "6️⃣",
      description: "테스트가 완료되면 개발자에게 리포트가 전송됩니다.",
      content: (
        <div className="space-y-4 mt-4">
          <p className="text-sm text-gray-700">제출된 리포트는 다음과 같이 개발팀에서 확인 후 빠르게 개선에 반영됩니다.</p>
          <div className="flex items-center justify-center">
           <img src={sample} alt="화면공유이미지" className="max-w-[90%] rounded-md shadow-md object-contain"/>
          </div>
        </div>
      ),
    },
  ]

  return (
    <div className='min-h-screen bg-[#F8F6F5]'>
        <TestInfoNavbar />
    <div className="w-full max-w-4xl mx-auto p-6">
      
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <BookOpen className='w-10 h-10' strokeWidth={2} />
          <h1 className="text-3xl font-bold text-gray-900">TestHub 테스터 가이드</h1>
        </div>
        <p className="text-gray-600 ml-16">
          TestHub는 서비스 테스트를 간편하게 도와주는 툴입니다. 아래 단계를 따라 테스트를 진행하고 리포트를
          제출해주세요.
        </p>
      </div>

      {/* Info Banner */}
      <div className="bg-orange-50 border-l-4 border-orange-500 rounded mb-6 p-4">
        <div className="flex gap-3">
          <div className="text-orange-600 text-xl flex-shrink-0">ℹ️</div>
          <div className="text-sm text-orange-900">
            <p className="font-semibold">TestHub 서비스 테스트 단계</p>
            <p className="mt-1">각 단계를 차례대로 완료하여 최고 품질의 테스트 리포트를 제출하세요.</p>
          </div>
        </div>
      </div>

      {/* Accordion */}
      <div className="space-y-3 mb-8">
        {accordionItems.map((item) => (
          <div
            key={item.id}
            className="border border-gray-200 rounded-lg overflow-hidden bg-white hover:shadow-md transition-shadow"
          >
            <button
              onClick={() => toggleAccordion(item.id)}
              className="w-full px-6 py-4 flex items-center justify-between hover:bg-orange-50 transition-colors"
            >
              <div className="flex items-center gap-4 text-left flex-1">
                <div className="flex-shrink-0">
                  <div className="bg-orange-500 text-white rounded-lg w-10 h-10 flex items-center justify-center font-bold text-lg">
                    {item.emoji.split("")[0]}
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{item.title}</h3>
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "w-5 h-5 text-gray-600 transition-transform flex-shrink-0",
                  openId === item.id && "rotate-180",
                )}
              />
            </button>

            {/* Content */}
            {openId === item.id && <div className="px-6 py-4 bg-gray-50 border-t border-gray-200"><p className="text-sm text-gray-600 mt-1">{item.description}</p>{item.content} </div>}
          </div>
        ))}
      </div>

      {/* Tips Section */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex gap-3">
          <span className="text-2xl flex-shrink-0"></span>
          <div>
            <h3 className="font-semibold text-blue-900 text-lg">Tip</h3>
            <ul className="mt-3 space-y-2 text-sm text-blue-800">
              {/* <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-1">•</span>
                <span>가능한 실제 사용 환경과 동일한 조건에서 테스트해주세요.</span>
              </li> */}
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-1">•</span>
                <span>명확한 오류 설명과 캡처 이미지는 개발자에게 큰 도움이 됩니다.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-1">•</span>
                <span>테스트 중 모든 기능을 꼼꼼히 확인해주세요.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
    </div>
  )
}
