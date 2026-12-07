import { apiRequest } from './client.js'
import { getAuth } from './authStorage.js'

function authToken() {
  return getAuth()?.token
}

export function getProfile() {
  return apiRequest('/api/me', { token: authToken() })
}

export function updateProfile({ nickname, phone }) {
  return apiRequest('/api/me', {
    method: 'PUT',
    body: { nickname, phone },
    token: authToken(),
  })
}

// 바꾸려는 설정만 넘긴다 (넘기지 않은 설정은 그대로 둔다)
export function updateNotifications({ tripAlertsEnabled, scheduleAlertsEnabled }) {
  return apiRequest('/api/me/notifications', {
    method: 'PUT',
    body: { tripAlertsEnabled, scheduleAlertsEnabled },
    token: authToken(),
  })
}

export function updateMarketingConsent({ marketingConsent }) {
  return apiRequest('/api/me/marketing', {
    method: 'PUT',
    body: { marketingConsent },
    token: authToken(),
  })
}

export function changePassword({ currentPassword, newPassword }) {
  return apiRequest('/api/me/password', {
    method: 'PUT',
    body: { currentPassword, newPassword },
    token: authToken(),
  })
}

// 네이버 가입 회원의 탈퇴 인증번호를 계정 이메일로 보낸다
export function requestWithdrawalCode() {
  return apiRequest('/api/me/withdrawal/code', { method: 'POST', token: authToken() })
}

// 탈퇴는 확인 문구('회원탈퇴')와, 이메일 가입 회원은 현재 비밀번호, 네이버 가입 회원은 이메일 인증번호를 서버에서도 검사한다
export function withdraw({ password, confirmText, code }) {
  return apiRequest('/api/me/withdrawal', {
    method: 'POST',
    body: { password, confirmText, code },
    token: authToken(),
  })
}

// 내가 받은 운영 경고: { warningLimit, warnings: [{ reason, createdAt }] }
export function getMyWarnings() {
  return apiRequest('/api/me/warnings', { token: getAuth()?.token })
}
