import { apiRequest } from './client.js'
import { getAuth } from './authStorage.js'

export function getAdminUsers() {
  return apiRequest('/api/admin/users', { token: getAuth()?.token })
}

export function restoreAdminUser(userId) {
  return apiRequest(`/api/admin/users/${userId}/restore`, { method: 'POST', token: getAuth()?.token })
}


// 답변 저장 (이미 답변한 문의는 답변을 고친다)
export function answerAdminInquiry(inquiryId, answer) {
  return apiRequest(`/api/admin/inquiries/${inquiryId}/answer`, { method: 'PUT', body: { answer }, token: getAuth()?.token })
}

// 문의 글 삭제
export function deleteAdminInquiry(inquiryId) {
  return apiRequest(`/api/admin/inquiries/${inquiryId}`, { method: 'DELETE', token: getAuth()?.token })
}

// 회원 경고. 돌려받는 값: { warningCount, warningLimit, withdrawn } (3번째 경고면 withdrawn=true, 강제 탈퇴됨)
export function warnAdminUser(userId, reason) {
  return apiRequest(`/api/admin/users/${userId}/warnings`, { method: 'POST', body: { reason }, token: getAuth()?.token })
}

// 강제 탈퇴 (14일 보관 뒤 파기, 그 안에는 복구 가능)
export function withdrawAdminUser(userId) {
  return apiRequest(`/api/admin/users/${userId}/withdraw`, { method: 'POST', token: getAuth()?.token })
}
