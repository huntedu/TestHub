import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import axios from 'axios';
import type { Method, AxiosRequestConfig, AxiosInstance } from 'axios';
import axiosRetry from 'axios-retry';

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

const apiInstance: AxiosInstance = axios.create({
    baseURL: BASE_URL,
});

axiosRetry(apiInstance, {
    retries: 3,
    retryDelay: (retryCount) => {
        return retryCount * 1000;
    },
    retryCondition: (error) => {
        const status = error.response?.status;
        return !status || status === 429 || (status >= 500 && status <= 599);
    },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export async function apiRequest(method: Method, url: string, body?: Record<string, any> | FormData) {
  try {
    const storageData = await chrome.storage.session.get(['accessToken']);
    const token = storageData.accessToken;
    
    const headers: Record<string, string> = {};

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config: AxiosRequestConfig = {
      url: url,                 // 엔드포인트
      method: method,           // HTTP 메서드
      headers: headers,         // 위에서 만든 헤더
      withCredentials: true,    // 'credentials: "include"'와 동일
      validateStatus: (status) => status >= 200 && status < 300,
    };

    if (body) {
      config.data = body;
      if (!(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
      }
    }

    const response = await apiInstance(config);
    
    return response.data;

  } catch (error) {
    // console.error(`API Error: ${method} ${BASE_URL}${url}`, error);
    
    if (axios.isAxiosError(error)) {
      // console.error('Error Response:', error.response?.status, error.response?.data);
    }
  }
}

async function getHostTabInfo(): Promise<chrome.tabs.Tab | null> {
  try {
    const data = await chrome.storage.session.get('hostTabId');
    const tabId = data.hostTabId;
    if (tabId) {
      const tab = await chrome.tabs.get(tabId);
      return tab;
    } else {
      // console.warn('저장된 hostTabId가 없습니다.');
      return null;
    }
  } catch (error) {
    // console.error('호스트 탭 정보 가져오기 실패:', error);
    return null;
  }
}

export async function getHostPageDomain(): Promise<string | null> {
  const hostTab = await getHostTabInfo();

  if (hostTab && hostTab.url) {
    try {
      const url = new URL(hostTab.url);
      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.hostname;
      }
    } catch (e) {
      // console.error("유효하지 않은 URL:", hostTab.url, e);
      return null;
    }
  }
  return null;
}

async function getActiveTabInfo(): Promise<chrome.tabs.Tab | null> {
  try {
    // 현재 창의 활성화된 탭을 쿼리
    const tabs = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    if (tabs && tabs.length > 0) {
      return tabs[0];
    } else {
      // console.warn('활성 탭을 찾을 수 없습니다.');
      return null;
    }
  } catch (error) {
    // console.error('활성 탭 정보 가져오기 실패:', error);
    return null;
  }
}

// 함수 이름을 getActivePageDomain 등으로 변경
export async function getActivePageDomain(): Promise<string | null> {
  // 방금 만든 새 함수를 호출
  const activeTab = await getActiveTabInfo();

  if (activeTab && activeTab.url) {
    try {
      const url = new URL(activeTab.url);
      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.hostname;
      }
      // http/https가 아닌 chrome://, file:// 등은 null 반환
      // console.warn('유효하지 않은 프로토콜:', url.protocol);
      return null; 
    } catch (e) {
      // console.error("유효하지 않은 URL:", activeTab.url, e);
      return null;
    }
  }
  return null;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'application/octet-stream';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}