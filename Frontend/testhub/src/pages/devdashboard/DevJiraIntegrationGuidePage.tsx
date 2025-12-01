
import type React from "react"

import { useState, useEffect } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { useProjectStore } from '@/store/useProjectStore';

interface AccordionItem {
  id: number
  title: string
  description: string
  content: React.ReactNode
}

export default function DevJiraIntegerationGuidePage() {
  const [openId, setOpenId] = useState<number | null>(null)
  const { items, loadProjects } = useProjectStore();
  
  const toggleAccordion = (id: number) => {
    setOpenId(openId === id ? null : id)
  }

  useEffect(() => {
    if (items.length === 0) void loadProjects();
    loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const JiraIcon = new URL('../../../assets/JiraIcon.png', import.meta.url).href
  const JiraGuide11 = new URL('../../../assets/jiraguide/상세페이지이동.png', import.meta.url).href 
  const JiraGuide12 = new URL('../../../assets/jiraguide/지라이슈생성버튼.png', import.meta.url).href 
  const JiraGuide13 = new URL('../../../assets/jiraguide/지라이슈생성.png', import.meta.url).href 
  const JiraGuide14 = new URL('../../../assets/jiraguide/지라oauth2.png', import.meta.url).href 
  const JiraGuide15 = new URL('../../../assets/jiraguide/지라상태관리.png', import.meta.url).href 

  

  const accordionItems: AccordionItem[] = [
    {
      id: 1,
      title: "Jira 계정이 없다면?",
      description: "먼저 Jira Cloud 계정을 만들어야 합니다. 아래 링크를 클릭하여 계정을 생성하세요.",
      content: (
        <div className="space-y-4  mt-4">
                    <a
            href="https://id.atlassian.com/signup?continue=https%3A%2F%2Fwww.atlassian.com%2Fgateway%2Fapi%2Fstart%2Fauthredirect"
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full"
          >
            <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-10 rounded-md transition-colors text-sm">
              지라 회원가입하기
            </button>
          </a>
          <div className="bg-gray-50 border border-gray-200 rounded-md p-4 text-sm text-gray-700 space-y-2">
            <p className="font-medium">회원가입 완료 후 진행 사항:</p>
            <ul className="list-disc list-inside space-y-1 text-gray-600">
              <li>자신의 프로젝트를 생성하세요</li>
              <li>프로젝트 키(Project Key)를 확인하세요 (예: SSP, OPS, DEV)</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      title: "모달 창 입력 가이드",
      description: 'TestHub 내 "지라 설정" 창에 아래 정보를 입력하세요.',
      content: (
        <div className="space-y-4  mt-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-blue-100 border-b-2 border-gray-200">
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">항목</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">설명</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-800">예시</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">지라 도메인명</td>
                  <td className="px-4 py-3 text-gray-700">Jira Cloud의 고유 주소입니다. 반드시 atlassian.net까지 입력하세요.</td>
                  <td className="px-4 py-3 text-gray-600 font-mono text-xs">https://acme.atlassian.net</td>
                </tr>
            
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">프로젝트 키</td>
                  <td className="px-4 py-3 text-gray-700">연결할 Jira 프로젝트의 키를 입력합니다.</td>
                  <td className="px-4 py-3 text-gray-600 font-mono text-xs">SSP, S13P10Z099</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ),
    },
     {
      id: 3,
      title: "Jira Issue 생성 방법",
      description: "개발자 대시보드에서 테스터가 제출한 에러 리포트 중 지라 관리가 필요한 사항을 이슈로 만들어보세요!",
      content: (
        <div className="space-y-6 mt-4">
          <div className="space-y-6">
            {[
              {
                step: "1",
                title: "프로젝트 유저 리포트 상세 페이지로 이동",
                details: "먼저, 테스터가 제출한 리포트 목록에서 궁금한 오류 카드를 클릭하여 상세 페이지로 이동해주세요.",
                image: JiraGuide11,
              },
              {
                step: "2",
                title: "Jira 아이콘 클릭",
                details: "리포트를 확인한 뒤, 해당 오류를 Jira에서 관리하고 싶다면 카드 오른쪽 상단에 있는 Jira 아이콘을 눌러주세요.",
                image: JiraGuide12,
              },
              {
                step: "3",
                title: "Jira 이슈 내용 작성하기",
                details: "팝업 창이 열리면 항목들을 차례로 입력해 주세요.",
                image: JiraGuide13,
              },
              {
                step: "4",
                title: "Jira Oauth2 로그인 인증",
                details: "이슈 생성을 위해 Jira 권한이 필요해요. Atlassian OAuth2 로그인 화면이 열리면 안내에 따라 인증을 완료해주세요.",
                image: JiraGuide14,
              },
              {
                step: "5",
                title: "지라 페이지에서 확인",
                details: '생성이 완료되면, 이제 사용자님의 Jira 프로젝트 페이지로 이동해 방금 만든 이슈를 직접 확인할 수 있어요. 필요한 담당자 배정, 우선순위 설정 등 관리도 여기서 진행하면 됩니다.',
              },
              {
                step: "6",
                title: "Jira 상태 자동 연동 확인",
                details:     "이슈 생성 시 해당 이슈와 연결된 웹훅(Webhook)이 자동으로 만들어져요.\n" +
                            "Jira에서 이슈 상태가 변경되면 에러 카드에서도 해당 상태가 실시간으로 반영되어 별도의 작업 없이 진행 상황을 확인할 수 있어요.",
                  image: JiraGuide15,
              },
            ].map((item) => (
              <div key={item.step} className="flex flex-col gap-3">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-semibold text-sm">
                      {item.step}
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{item.title}</p>
                    <p className="text-sm text-gray-600 mt-1">{item.details}</p>
                  </div>
                </div>
                {item.image && (
                  <img
                    src={item.image}
                    alt={`Jira step ${item.step}`}
                    className="mx-auto w-full max-w-xl max-h-80 object-contain border border-gray-200 rounded-lg shadow-sm bg-white"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
            <p className="text-sm text-blue-900 font-medium">💡 팁</p>
            <p className="text-sm text-blue-800 mt-1">
              에러 카드에서도 Jira 생성 여부와 상태를 바로 확인할 수 있어요!
              대시보드에서 곧바로 현재 이슈 진행 상황을 파악해보세요
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 4,
      title: "예시 입력 요약",
      description: "위 단계들을 완료한 후 입력해야 할 정보의 예시입니다.",
      content: (
        <div className="bg-gray-50 border border-gray-200 rounded-md p-4 space-y-3  mt-4">
          <div className="text-sm">
            <p className="font-medium text-gray-900">연동 예시 입력 정보:</p>
            <ul className="mt-3 space-y-2 text-gray-700">
              <li>
                • <strong>지라 도메인명:</strong> https://yourcompany.atlassian.net
              </li>
              <li>
                • <strong>프로젝트 키:</strong> PROJ (또는 설정한 프로젝트 키)
              </li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="font-medium text-gray-900">지라 이슈 입력 정보:</p>
            <ul className="mt-3 space-y-2 text-gray-700">
              <li>
                • <strong>요약(summary):</strong> [FE] : UI 깨짐 버그 이슈
              </li>
              <li>
                • <strong>설명(description):</strong> 특정 페이지에서 화면 조정 시 UI 깨짐 이슈가 있습니다.
              </li>
              <li>
                • <strong>이슈 타입(Issue type):</strong> Story, Task, Bug
              </li>
            </ul>
          </div>
        </div>
        
      ),
    },
    {
      id: 5,
      title: "참고사항",
      description: "",
      content: (
        <div className="space-y-3 text-sm text-gray-700  mt-4">
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
            <p className="font-medium text-yellow-900">⚠️ 주의사항</p>
            <ul className="mt-2 space-y-1 list-disc list-inside text-yellow-800">
              <li>프로젝트 키는 정확하게 입력해야 합니다</li>
              <li>Jira 도메인명에는 https://를 포함하여 입력하세요</li>
              <li>한 계정으로는 최대 5개까지 프로젝트를 연동할 수 있습니다!</li>
            </ul>
          </div>
          <div>
            <div className="bg-gray-100 border border-gray-200 rounded-md p-3">
              <p className="font-medium text-gray-900">? 도움말</p>
              <p className="mt-2 text-gray-600">문제가 발생한 경우, 다음을 확인하세요:</p>
              <ul className="mt-2 space-y-1 list-disc list-inside">
                <li>Jira 계정이 활성화되어 있는지 확인</li>
                <li>프로젝트 권한이 있는지 확인</li>
              </ul>
            </div>
            
          </div>
        </div>
      ),
    },
  ]

  return (
    <div className="w-full max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <img src={JiraIcon} alt="Jira" className="h-8 w-8" />
          <h1 className="text-2xl font-bold text-gray-900">TestHub X Jira 연동 가이드</h1>
        </div>
        <p className="text-gray-600 ml-11">TestHub와 Jira Cloud를 연결하는 단계별 설정 가이드.</p>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border-l-4 border-blue-500 rounded mb-6 p-4">
        <div className="flex gap-3">
          <div className="text-blue-600 text-xl">ℹ️</div>
          <div className="text-sm text-blue-900">
            <p className="font-medium">실제 값은 여러분의 Jira Cloud 환경에 맞게 바꿔 사용하세요.</p>
            <p>아래 예시는 제공된 코드와 화면 기준으로 정리한 샘플 가이드입니다.</p>
          </div>
        </div>
      </div>

      {/* Accordion */}
      <div className="space-y-3">
        {accordionItems.map((item) => (
          <div
            key={item.id}
            className="border border-gray-200 rounded-lg overflow-hidden bg-white hover:shadow-sm transition-shadow"
          >
            <button
              onClick={() => toggleAccordion(item.id)}
              className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-4 text-left flex-1">
                <div className="flex-shrink-0">
                  <div className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold text-sm">
                    {item.id}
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
            {openId === item.id && (
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                <p className="text-sm text-gray-600">{item.description}</p>
                {item.content}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
