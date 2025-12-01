// src/lib/userAPI.ts
import { apiRequest, getActivePageDomain } from "@/lib/utils"; 

const BASE_URL = import.meta.env.VITE_API_BASE_URL; // .env에서 API 기본 경로 로드
const EXTENSION_ID = import.meta.env.VITE_EXTENSION_ID
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID; 

export async function loginUser(loginId: string, password: string) {
  try {
    const response = await fetch(`${BASE_URL}/api/public/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Client-Source": "chromeExtension",
        "Chrome-Extension-Id": EXTENSION_ID,
      },
      body: JSON.stringify({ loginId, password }),
      credentials: "include"
    });

    if (!response.ok) {
      throw new Error(`서버 오류: ${response.status}`);
    }
    
    
    const authHeader: string | null = response.headers.get('Authorization');

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token: string = authHeader.split(' ')[1];

      // 2. chrome.storage.session에 "accessToken" 키로 저장
      try {
          await chrome.storage.session.set({ accessToken: token });
      } catch (error) {
          // console.error('토큰 저장 중 오류 발생:', error);
          throw error;
      }

    } else {
        // console.warn('Authorization 헤더가 없거나 형식이 올바르지 않습니다.');
    }
  } catch (err) {
    // console.error("로그인 요청 실패:", err);
    throw err;
  }
}

export async function checkPermission(secretKey: String) {
  try {
    const url = await getActivePageDomain()
    const body = {"url": url, "secretKey": secretKey};
    const permission = await apiRequest('POST', '/api/auth/user/participation/check', body);
    const ret = {permission:permission, url:url};
    return ret;
  } catch (error) {
    // console.error('정보 조회 실패', error);
  }
}

export async function googleLogin() {

  if (!GOOGLE_CLIENT_ID) {
    // console.error("VITE_GOOGLE_CLIENT_ID가.env 파일에 설정되지 않았습니다.");
    throw new Error("Google 클라이언트 ID가 구성되지 않았습니다.");
  }

  const REDIRECT_URL = chrome.identity.getRedirectURL();
  const SCOPES = ["openid", "email", "profile"];

  let authUrl = "https://accounts.google.com/o/oauth2/v2/auth";
  const params = {
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: REDIRECT_URL,
      response_type: "code",
      scope: SCOPES.join(" "),
  };
  authUrl += `?${new URLSearchParams(params).toString()}`;

  try {
    const responseUrlString = await chrome.identity.launchWebAuthFlow({
      url: authUrl,
      interactive: true
    });

    if (!responseUrlString) {
      throw new Error("인증 창이 사용자에 의해 닫혔습니다.");
    }

    const url = new URL(responseUrlString);
    const code = url.searchParams.get("code");
    const error = url.searchParams.get("error");

    if (error) {
      throw new Error(`Google OAuth 인증 오류: ${error}`);
    }

    if (!code) {
      throw new Error("Google 응답에서 인증 코드를 찾을 수 없습니다.");
    }
    const response = await fetch(`${BASE_URL}/api/public/login/oauth2/callback/google`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Client-Source": "chromeExtension",
        "Chrome-Extension-Id": EXTENSION_ID,
      },
      
      body: JSON.stringify({ 
          code: code
      }),
      credentials: "include"
    });

    if (!response.ok) {
      throw new Error(`서버 토큰 교환 오류: ${response.status}`);
    }

    const authHeader: string | null = response.headers.get('Authorization');

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token: string = authHeader.split(' ')[1];

      try {
          await chrome.storage.session.set({ accessToken: token });
          ("Google 로그인 성공, JWT 토큰 저장 완료.");
      } catch (storageError) {
          // console.error('토큰 저장 중 오류 발생:', storageError);
          throw storageError;
      }
    } else {
        // console.warn('서버 응답에 Authorization 헤더가 없거나 형식이 올바르지 않습니다.');
    }

  } catch (err) {
    // console.error("Google 로그인 과정 실패:", err);
    throw err;
  }
}


