import { getAuth } from '../api/authStorage.js'
import AdminUserList from '../components/AdminUserList.jsx'
import './Admin.css'

// 관리자: 회원 목록·경고·강제 탈퇴·탈퇴 회원 복구 (고객 문의 답변·경고·삭제는 문의하기 게시판에서 한다)
export default function Admin() {
  return (
    <div className="admin">
      <h1 className="admin__title">관리자</h1>
      <p className="admin__subtitle">{getAuth()?.email} 계정으로 접속 중</p>

      <AdminUserList />
    </div>
  )
}
