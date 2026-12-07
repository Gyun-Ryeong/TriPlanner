import { useEffect, useState } from 'react'
import { getAdminUsers, restoreAdminUser, withdrawAdminUser } from '../api/admin.js'
import AdminWarnModal, { WARNING_LIMIT } from './AdminWarnModal.jsx'
import ConfirmModal from './ConfirmModal.jsx'
import Loading, { Busy } from './Loading.jsx'

function formatDate(value) {
  if (!value) return '-'
  return value.slice(0, 16).replace('T', ' ')
}

export default function AdminUserList() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [keyword, setKeyword] = useState('')
  const [restoreTarget, setRestoreTarget] = useState(null)
  const [restoring, setRestoring] = useState(false)
  const [restoreError, setRestoreError] = useState('')
  const [warnTarget, setWarnTarget] = useState(null)
  const [withdrawTarget, setWithdrawTarget] = useState(null)
  const [withdrawing, setWithdrawing] = useState(false)
  const [withdrawError, setWithdrawError] = useState('')
  const [notice, setNotice] = useState('')

  function fetchUsers() {
    return getAdminUsers()
      .then((data) => {
        setUsers(data)
        setError('')
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  // 탈퇴 회원 복구: 보관 기간 안에만 가능하다
  async function handleRestore() {
    setRestoring(true)
    setRestoreError('')
    try {
      await restoreAdminUser(restoreTarget.userId)
      setRestoreTarget(null)
      reloadUsers()
    } catch (err) {
      setRestoreError(err.message)
    } finally {
      setRestoring(false)
    }
  }

  function handleWarned(result) {
    setNotice(result.withdrawn
      ? `경고 ${result.warningCount}회가 쌓여 ${warnTarget.label} 회원을 강제 탈퇴 처리했어요.`
      : `${warnTarget.label} 회원에게 경고했어요 (${result.warningCount}/${result.warningLimit}회).`)
    setWarnTarget(null)
    reloadUsers()
  }

  // 강제 탈퇴: 일반 탈퇴처럼 14일 보관 뒤 파기, 그 안에는 복구할 수 있다
  async function handleWithdraw() {
    setWithdrawing(true)
    setWithdrawError('')
    try {
      await withdrawAdminUser(withdrawTarget.userId)
      setNotice(`${withdrawTarget.email} 회원을 강제 탈퇴 처리했어요.`)
      setWithdrawTarget(null)
      reloadUsers()
    } catch (err) {
      setWithdrawError(err.message)
    } finally {
      setWithdrawing(false)
    }
  }

  function closeRestore() {
    setRestoreTarget(null)
    setRestoreError('')
  }

  function reloadUsers() {
    setLoading(true)
    fetchUsers()
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const query = keyword.trim().toLowerCase()
  const filtered = query
    ? users.filter((user) =>
        [user.email, user.nickname, user.phone].some((value) => value?.toLowerCase().includes(query)),
      )
    : users

  return (
    <section className="card admin__section">
      <div className="admin__row">
        <div>
          <h2 className="admin__heading">회원 목록</h2>
          <p className="admin__hint">
            전체 {users.length}명{query && ` · 검색 결과 ${filtered.length}명`} (최근 가입순)
          </p>
        </div>
        <div className="admin__actions">
          <input
            className="admin__search"
            type="search"
            placeholder="이메일·닉네임·전화번호 검색"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
          <button type="button" className="btn" onClick={reloadUsers} disabled={loading}>
            <Busy busy={loading}>새로고침</Busy>
          </button>
        </div>
      </div>

      {error && <p className="admin__error">{error}</p>}
      {notice && <p className="admin__notice" role="status">{notice}</p>}

      <div className="admin__table-wrap">
        <table className="admin__table">
          <thead>
            <tr>
              <th>ID</th>
              <th>이메일(아이디)</th>
              <th>닉네임</th>
              <th>전화번호</th>
              <th>가입일</th>
              <th>여행 수</th>
              <th>여행 알림</th>
              <th>마케팅 동의</th>
              <th>경고</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((user) => (
              <tr key={user.userId}>
                <td>{user.userId}</td>
                <td>
                  {user.email}
                  {user.admin && <span className="badge badge-warn admin__role">관리자</span>}
                </td>
                <td>{user.nickname || '-'}</td>
                <td>{user.phone || '-'}</td>
                <td>{formatDate(user.createdAt)}</td>
                <td>{user.tripCount}</td>
                <td>{user.tripAlertsEnabled ? '켜짐' : '꺼짐'}</td>
                <td>{user.marketingConsent ? '동의' : '-'}</td>
                <td>{user.warningCount > 0 ? `${user.warningCount}/${WARNING_LIMIT}` : '-'}</td>
                <td>
                  {user.withdrawnAt ? (
                    <>
                      <span className="badge badge-danger">탈퇴</span>
                      <span className="admin__hint"> {formatDate(user.purgeAt)} 파기 예정 </span>
                      <button type="button" className="btn" onClick={() => setRestoreTarget(user)}>
                        복구
                      </button>
                    </>
                  ) : (
                    <>
                      정상
                      {!user.admin && (
                        <span className="admin__user-actions">
                          <button
                            type="button"
                            className="btn"
                            onClick={() => {
                              setNotice('')
                              setWarnTarget({
                                userId: user.userId,
                                label: user.nickname ? `${user.nickname} (${user.email})` : user.email,
                                warningCount: user.warningCount,
                              })
                            }}
                          >
                            경고
                          </button>
                          <button
                            type="button"
                            className="btn"
                            onClick={() => {
                              setWithdrawError('')
                              setWithdrawTarget(user)
                            }}
                          >
                            강제 탈퇴
                          </button>
                        </span>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
            {loading && (
              <tr>
                <td colSpan={10}>
                  <Loading text="회원 목록을 불러오는 중..." />
                </td>
              </tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={10} className="admin__empty">
                  {query ? '검색 결과가 없습니다.' : '회원이 없습니다.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {warnTarget && (
        <AdminWarnModal target={warnTarget} onDone={handleWarned} onCancel={() => setWarnTarget(null)} />
      )}

      {withdrawTarget && (
        <ConfirmModal
          title="회원을 강제 탈퇴시킬까요?"
          message={`${withdrawTarget.email} 회원의 로그인을 바로 막고, 14일 뒤 회원 정보와 여행·문의를 모두 지워요.\n14일 안에는 '복구'로 되돌릴 수 있어요.`}
          confirmLabel="강제 탈퇴"
          busyLabel="처리 중..."
          danger
          busy={withdrawing}
          error={withdrawError}
          onConfirm={handleWithdraw}
          onCancel={() => setWithdrawTarget(null)}
        />
      )}

      {restoreTarget && (
        <ConfirmModal
          title="계정을 복구할까요?"
          message={`${restoreTarget.email} 회원의 탈퇴를 취소하고 계정을 복구해요.`}
          confirmLabel="복구"
          busyLabel="복구 중..."
          busy={restoring}
          error={restoreError}
          onConfirm={handleRestore}
          onCancel={closeRestore}
        />
      )}
    </section>
  )
}
