import logo from "@/assets/TestHub.svg";

export default function LandingFooter() {
  return (
    <footer className="bg-gray-900 text-white py-12">
      <div className="max-w-7xl mx-auto px-6">
        <img src={logo} alt="TestHub Logo" className="h-8 w-auto mb-4" />

        <p className="text-gray-400 text-sm ml-2">
          © TestHub 2025. All rights reserved.
          </p>
          {/* <p className="text-gray-400 text-sm">
          사업자등록번호: 123-45-67890 | 대표: 홍길동  
          </p> */}
          {/* <p className="text-gray-400 text-sm">
          주소: 서울특별시 강남구 테헤란로 123  
          </p> */}
          {/* <p className="text-gray-400 text-sm">
          Contact:  
          </p> */}
          
          
          
      </div>
    </footer>
  )
}
