import { apiRequest } from './client.js'

// consents: { terms, privacy } 는 필수 동의, { tripAlerts, marketing } 는 선택 동의
export function signup({ email, password, nickname, phone, consents }) {
  return apiRequest('/api/auth/signup', {
    method: 'POST',
    body: {
      email,
      password,
      nickname,
      phone,
      agreeTerms: consents.terms,
      agreePrivacy: consents.privacy,
      agreeTripAlerts: consents.tripAlerts,
      agreeMarketing: consents.marketing,
    },
  })
}

// 네이버로 처음 로그인한 사람의 약관 동의. 동의하면 계정이 만들어지고 로그인 정보가 돌아온다
export function naverSignup({ signupToken, consents }) {
  return apiRequest('/api/auth/naver/signup', {
    method: 'POST',
    body: {
      signupToken,
      agreeTerms: consents.terms,
      agreePrivacy: consents.privacy,
      agreeTripAlerts: consents.tripAlerts,
      agreeMarketing: consents.marketing,
    },
  })
}

export function login({ email, password }) {
  return apiRequest('/api/auth/login', { method: 'POST', body: { email, password } })
}
