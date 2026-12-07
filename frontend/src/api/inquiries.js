import { apiRequest } from './client.js'
import { getAuth } from './authStorage.js'

// 문의 게시판 (로그인 없이도 볼 수 있다). 로그인했으면 토큰을 보내서 내 글(mine)을 표시받는다.
// 비공개 문의는 title·content·answer 가 null 이고 locked=true, 작성자는 authorMasked('홍**')만 온다
export function getInquiryBoard() {
  return apiRequest('/api/inquiries', { token: getAuth()?.token })
}

// 문의 등록 (로그인 필요). privateInquiry 면 password(4~20자) 필요
export function createInquiry({ topic, title, content, privateInquiry, password }) {
  return apiRequest('/api/me/inquiries', {
    method: 'POST',
    body: { topic, title, content, privateInquiry, password: privateInquiry ? password : null },
    token: getAuth()?.token,
  })
}

// 비공개 문의 열기: 작성자 본인 + 글 비밀번호
export function unlockInquiry(inquiryId, password) {
  return apiRequest(`/api/me/inquiries/${inquiryId}/unlock`, { method: 'POST', body: { password }, token: getAuth()?.token })
}
