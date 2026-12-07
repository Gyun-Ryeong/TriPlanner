import { apiRequest } from './client.js'
import { getAuth } from './authStorage.js'

// 공지사항·자주 묻는 질문·이용약관. 읽기는 누구나, 쓰기는 관리자만 (서버가 요청마다 확인)
function adminToken() {
  return getAuth()?.token
}

// [{ noticeId, title, body(빈 줄로 문단 구분), noticeDate: 'YYYY-MM-DD' }] 최근 게시일부터
export function getNotices() {
  return apiRequest('/api/notices')
}

export function createNotice(notice) {
  return apiRequest('/api/admin/notices', { method: 'POST', body: notice, token: adminToken() })
}

export function updateNotice(noticeId, notice) {
  return apiRequest(`/api/admin/notices/${noticeId}`, { method: 'PUT', body: notice, token: adminToken() })
}

export function deleteNotice(noticeId) {
  return apiRequest(`/api/admin/notices/${noticeId}`, { method: 'DELETE', token: adminToken() })
}

// [{ faqId, category, question, answer, sortOrder }] sortOrder 순
export function getFaqs() {
  return apiRequest('/api/faqs')
}

export function createFaq(faq) {
  return apiRequest('/api/admin/faqs', { method: 'POST', body: faq, token: adminToken() })
}

export function updateFaq(faqId, faq) {
  return apiRequest(`/api/admin/faqs/${faqId}`, { method: 'PUT', body: faq, token: adminToken() })
}

export function deleteFaq(faqId) {
  return apiRequest(`/api/admin/faqs/${faqId}`, { method: 'DELETE', token: adminToken() })
}

// 이용약관: { docKey: 'terms', content, updatedAt }
export function getTerms() {
  return apiRequest('/api/documents/terms')
}

export function updateTerms(content) {
  return apiRequest('/api/admin/documents/terms', { method: 'PUT', body: { content }, token: adminToken() })
}
