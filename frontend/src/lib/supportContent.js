// 고객지원 화면 문구.
// 공지사항·자주 묻는 질문·이용약관은 관리자가 화면에서 고치도록 DB(notice, faq, site_document)로 옮겼다.
// 처음 내용은 저장소 맨 위의 migration_site_content.sql 이 넣는다.

// 문의 유형 (백엔드 InquiryService.TOPICS 와 같은 값)
export const CONTACT_TOPICS = ['서비스 이용', '오류 신고', '개인정보', '제안·기타']
