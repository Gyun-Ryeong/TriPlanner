// 문의 상태 표시와 날짜 형식 (문의하기 화면·관리자 화면 공용)
export const INQUIRY_STATUS = {
  WAITING: { label: '답변 대기', badge: 'badge-warn' },
  ANSWERED: { label: '답변 완료', badge: 'badge-safe' },
}

// '2026-12-07T14:03:12' → '2026.12.07 14:03'
export function formatInquiryDate(value) {
  if (!value) return ''
  return value.slice(0, 16).replace('T', ' ').replaceAll('-', '.')
}
