import '@/styles/landing.css'
import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Header from "@/components/landing/LandingHeader"
import HeroSection from "@/components/landing/LandingHeroSection"
import FeaturesSection from "@/components/landing/LandingFeatureSection"
import UsageSection from "@/components/landing/LandingUsageSection"
import Footer from "@/components/landing/LandingFooter"
import { PATH } from '@/app/path'

// 구글 로그인 용 페이지 로드 시점에 즉시 확인 (React 컴포넌트 밖에서)
// OAuth 콜백 페이지가 아닐 때만 체크 (리다이렉트 루프 방지)
if (typeof window !== 'undefined' && !window.location.pathname.includes('/oauth/callback')) {
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');
  
  if (token) {
    const callbackUrl = `/oauth/callback?token=${encodeURIComponent(token)}`;
    window.location.href = callbackUrl;
  }
}

export default function LandingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    // OAuth 콜백 페이지가 아닐 때만 토큰 체크 (리다이렉트 루프 방지)
    if (window.location.pathname.includes('/oauth/callback')) {
      return;
    }

    // OAuth 콜백에서 토큰이 랜딩 페이지로 리디렉션된 경우 처리
    const token = searchParams.get('token')
    
    if (token) {
      navigate(`${PATH.landing.oauthCallback}?token=${encodeURIComponent(token)}`, { replace: true })
      return
    }
  }, [searchParams, navigate])

  return (
    <main className="landing min-h-screen bg-background">
      <Header />
      <HeroSection />
      <FeaturesSection />
      <UsageSection />
      <Footer />
    </main>
  )
}
