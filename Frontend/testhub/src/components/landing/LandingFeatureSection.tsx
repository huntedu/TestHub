import { Users, Zap, BarChart3 } from "lucide-react"

export default function LandingFeatureSection() {
  const features = [
    {
      icon: Users,
      title: "테스트 모집 플랫폼",
      description: "개발자가 테스트 참가자를\n손쉽게 모집할 수 있는 통합 플랫폼",
    },
    {
      icon: Zap,
      title: "테스트 확장 프로그램",
      description: "자동 녹화 및 오류 리포트 기능으로\n효율적인 테스트 진행",
    },
    {
      icon: BarChart3,
      title: "개발자 대시보드",
      description: "AI가 피드백을 요약하고 인사이트를 제공하는\n스마트 대시보드",
    },
  ]

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 text-balance">
            테스트, 더 간단하고 똑똑하게
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto leading-relaxed break-keep">
            Testhub는 개발자와 테스터를 연결하는 사용자 테스트 플랫폼입니다. 구글폼, 이메일, 스프레드시트를 오가는
            불편함 없이 테스트 계획부터 피드백 관리까지 자동으로 처리합니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {features.map((feature, idx) => {
            const Icon = feature.icon
            return (
              <div
                key={idx}
                className="bg-white rounded-lg p-8 border border-gray-200 hover:shadow-lg transition text-center"
              >
                <div className="w-16 h-16 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Icon className="w-8 h-8 text-orange-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600 text-sm whitespace-pre-wrap leading-relaxed">{feature.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
