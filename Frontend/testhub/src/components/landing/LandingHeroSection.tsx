import { useEffect, useState } from "react";
import TextButton from '@/components/common/TextButton';
import { PATH } from '@/app/path';
import {getLandingOverview} from '@/api/landing/index.ts';
import mainImage from "@/assets/main.png";

export default function LandingHeroSection() {
  const [stats, setStats] = useState([
    { label: "공고 수", value: 0 },
    { label: "리포트 수", value: 0 },
    { label: "테스트 유저 수", value: 0 },
  ]);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const data = await getLandingOverview();

        setStats([
          { label: "공고 수", value: data.announcementCount },
          { label: "리포트 수", value: data.reportCount },
          { label: "테스트 유저 수", value: data.testUserCount },
        ]);
      } catch (error) {
        // console.error("Error fetching landing overview:", error);
      }
    };

    fetchOverview();
  }, []);

  return (
    <section className="relative bg-gradient-to-b from-orange-50 to-white py-8 md:py-12 min-h-screen flex flex-col items-center justify-center">
      <div className="max-w-7xl mx-auto px-8 w-full flex flex-col h-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center mx-8 mb-12 md:mb-16">
          {/* Left Content */}
          <div className="space-y-4 md:space-y-6">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight text-balance">
              테스트는 한 번에,
              <br />
              피드백은 한 눈에
            </h1>

            <p className="text-sm md:text-base text-gray-600 leading-relaxed max-w-lg">
              개발자와 테스트 유저를 연결하는 사용자 테스트 허브<br/>테스트 자동화와 피드백 관리를 한 곳에서 경험하세요.
            </p>

            <div className="flex gap-3 pt-2">
              <TextButton 
              className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 text-sm md:text-base"                                             
              label='로그인하기'
              variant='primary'
              onClick={() => window.location.href = PATH.landing.login}/>

              <TextButton
              className="border-orange-500 text-orange-500 hover:bg-orange-50 bg-transparent px-6 py-2 text-sm md:text-base"                                  
              label='회원가입하기'
              variant='white'
              onClick={() => window.location.href = PATH.landing.signup}/>
            </div>
          </div>

          {/* Right Image Placeholder */}
          <div className="rounded-lg aspect-[4/3] flex items-center justify-center w-full mx-auto">
            <img
              src={mainImage}
              alt="TestHub Preview"
              className="w-[60%] h-full object-cover"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {stats.map((stat, idx) => (
            <div
              key={idx}
              className="bg-white border border-gray-200 rounded-lg p-6 text-center hover:shadow-md transition-shadow duration-300"
            >
              <p className="text-3xl md:text-4xl font-bold text-orange-500 mb-2">{stat.value}</p>
              <p className="text-xs md:text-sm text-gray-600">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
