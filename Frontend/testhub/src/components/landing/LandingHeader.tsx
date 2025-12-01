import logo from "@/assets/TestHub.svg";
import { Link } from "react-router-dom";
import { PATH } from "@/app/path";


export default function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-200">                                                                   
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-center">                                                                            
        <Link to={PATH.landing.home}>
          <img src={logo} alt="TestHub Logo" className="h-10 w-auto cursor-pointer" />
        </Link>
      </div>
    </header>
  )
}
