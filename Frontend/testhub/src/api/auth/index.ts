// src/api/auth/index.ts
import { api } from '@/api/client';

export type UserType = 'TESTER' | 'DEVELOPER' | 'USER';

// 구글 OAuth 로그인: 브라우저 리다이렉트
export function redirectToGoogleOAuth(): void {
  const base = api.defaults.baseURL || '';
  const origin = base.replace(/\/+$/, '');
  const url = `${origin}/public/login/oauth2/authorization/google`;
  window.location.href = url;
}

// OAuth UserType 확인 (기능 비활성화)
/* export async function getOAuthUserType(): Promise<{ userType: string }> {
  const { data } = await api.get('/auth/user/user-type', { withCredentials: true });
  return data as { userType: string };
} */

// 로그인 (토큰은 응답 헤더 또는 바디에서 수신)
export async function login(body: { loginId: string; password: string }): Promise<{ token?: string }>{
  const res = await api.post('/public/login', body, { withCredentials: true, headers: { 'Content-Type': 'application/json' } });
  const headers = res.headers as Record<string, string | string[] | undefined>;
  
  // Axios는 헤더를 배열로도 반환할 수 있으므로 처리
  const authHeaderValue = Array.isArray(headers['authorization']) 
    ? headers['authorization'][0] 
    : headers['authorization'];
  const tokenFromHeader = authHeaderValue?.replace(/^Bearer\s+/i, '');
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tokenFromBody = typeof res.data === 'object' && res.data ? (res.data as any).accessToken : undefined;
  const token = tokenFromHeader ?? tokenFromBody;
  
  return { token };
}

// 마이페이지용 내 정보 조회 스키마
export interface MeResponse {
  nickname: string;
  email: string;
  profileImgPath: string | null; // 프로필 이미지 URL (없으면 null)
}

// 마이페이지 - 내 정보 조회 (GET /api/auth/user)
export async function me(): Promise<MeResponse> {
  const { data } = await api.get('/auth/user', { withCredentials: true });
  return data as MeResponse;
}

// 이메일 인증코드 발송
export async function sendEmail(email: string): Promise<void> {
  await api.post('/public/emailSend', { email }, { withCredentials: true });
}

// 이메일 인증 (성공 시 successCode 문자열 반환)
export async function verifyEmail(email: string, code: string): Promise<string> {
  const { data } = await api.post('/public/emailVerify', { email, code }, { withCredentials: true });
  return data as string;
}

// 아이디(=이메일) 중복 확인: 200 OK 이면 사용 가능
export async function checkId(loginId: string): Promise<void> {
  await api.get('/public/check-id', { params: { loginId }, withCredentials: true });
}

// 회원가입
export async function signup(body: {
  loginId: string;
  password: string;
  nickname: string;
  code: string;
  userType: UserType;
}): Promise<void> {
  await api.post('/public/signup', body, { withCredentials: true });
}

// 비밀번호 재설정 - 이메일 인증코드 발송
export async function sendRecoverEmail(email: string): Promise<void> {
  await api.post('/public/recoverEmailSend', { email }, { withCredentials: true });
}

// 비밀번호 재설정 - 이메일 인증코드 확인
export async function verifyRecoverEmail(email: string, code: string): Promise<string> {
  const { data } = await api.post('/public/recoverEmailVerify', { email, code }, { withCredentials: true });
  return data as string;
}

// 비밀번호 재설정
export async function recoverPassword(body: {
  loginId: string;
  password: string;
  code: string;
}): Promise<void> {
  await api.post('/public/recover', body, { withCredentials: true });
}

// 닉네임 변경
export async function changeNickname(nickname: string): Promise<void> {
  await api.patch('/auth/user/nickname', { nickname }, { withCredentials: true });
}

// 유저 관련 공고 조회
export type UserAnnouncementState = 'IN_PROGRESS' | 'COMPLETED' | 'FAIL';

export interface UserAnnouncement {
  title: string;
  announcementId: number;
  createdAt: string;    // ISO 8601
  testEndDate: string;  // ISO 8601
  userAnnouncementState: UserAnnouncementState;
  testLink: string;
  testSecretKey: string;
}

// 신청한 공고 목록 (GET /api/auth/user/announcements)
export async function getUserAnnouncements(): Promise<UserAnnouncement[]> {
  const { data } = await api.get('/auth/user/announcements', { withCredentials: true });
  return data as UserAnnouncement[];
}

// 프로필 이미지 변경 (PATCH /api/auth/user/profile-image, form-data: image=file)
export async function changeProfileImage(file: File): Promise<{ profileImgPath: string }> {
  const form = new FormData();
  form.append('image', file, file.name);
  const { data } = await api.patch('/auth/user/profile-image', form, {
    withCredentials: true,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data; // 예: "https://cdn.example.com/u/123/avatar.png"
}

// 프로필 이미지 삭제 (DELETE /api/auth/user/profile-image)
export async function deleteProfileImage(): Promise<void> {
  await api.delete('/auth/user/profile-image', { withCredentials: true });
}

// OAuth 프로필 완성 (PATCH /api/auth/user/profile-complete)
// role이 ROLE_USER인 경우 nickname과 userType을 받아서 완성
// 새 토큰이 헤더나 응답 본문에 포함될 수 있으므로 반환 타입 수정
export async function completeOAuthProfile(body: {
  nickname: string;
  userType: 'TESTER' | 'DEVELOPER';
}): Promise<string | null> {
  const response = await api.patch('/auth/user/profile-complete', body, { withCredentials: true });
  
  // 응답 헤더에서 새 토큰 확인
  // Axios는 헤더를 AxiosHeaders 객체로 반환하므로 타입 캐스팅 필요
  const headers = response.headers as Record<string, string | string[] | undefined>;
  
  // Axios는 헤더 키를 소문자로 정규화하지만, 대소문자 모두 확인
  const authHeaderValue = Array.isArray(headers['authorization']) 
    ? headers['authorization'][0] 
    : headers['authorization'] 
    ?? (Array.isArray(headers['Authorization']) 
      ? headers['Authorization'][0] 
      : headers['Authorization']);
  
  const tokenFromHeader = authHeaderValue?.replace(/^Bearer\s+/i, '') 
    ?? (Array.isArray(headers['accessToken']) ? headers['accessToken'][0] : headers['accessToken'])
    ?? (Array.isArray(headers['accesstoken']) ? headers['accesstoken'][0] : headers['accesstoken'])
    ?? (Array.isArray(headers['access-token']) ? headers['access-token'][0] : headers['access-token']);
  
  // 응답 본문에서 새 토큰 확인
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tokenFromBody = typeof response.data === 'object' && response.data 
    ? (response.data as any).accessToken 
    : undefined;
  
  return tokenFromHeader ?? tokenFromBody ?? null;
}
