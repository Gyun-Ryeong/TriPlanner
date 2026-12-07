import { useState } from 'react'
import { warnAdminUser } from '../api/admin.js'
import ConfirmModal from './ConfirmModal.jsx'
import './AdminWarnModal.css'

const REASON_MAX = 200
// 백엔드 ModerationService.WARNING_LIMIT 와 같은 값
export const WARNING_LIMIT = 3

// 관리자 경고 창: 사유를 적어 경고한다. 이번이 마지막(3번째) 경고면 강제 탈퇴된다고 미리 알린다
// target: { userId, label(이메일·닉네임), warningCount(모르면 null) }
export default function AdminWarnModal({ target, defaultReason = '', onDone, onCancel }) {
  const [reason, setReason] = useState(defaultReason)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const last = target.warningCount != null && target.warningCount + 1 >= WARNING_LIMIT

  async function handleConfirm() {
    setBusy(true)
    setError('')
    try {
      onDone(await warnAdminUser(target.userId, reason.trim()))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const countText = target.warningCount != null ? `지금까지 경고 ${target.warningCount}회. ` : ''
  return (
    <ConfirmModal
      title="회원에게 경고할까요?"
      message={`${target.label} 회원에게 경고를 줘요. ${countText}경고가 ${WARNING_LIMIT}회 쌓이면 자동으로 강제 탈퇴돼요.${last ? '\n이번 경고로 강제 탈퇴돼요.' : ''}`}
      confirmLabel={last ? '경고하고 탈퇴 처리' : '경고하기'}
      busyLabel="처리 중..."
      danger={last}
      busy={busy}
      error={error}
      confirmDisabled={!reason.trim()}
      onConfirm={handleConfirm}
      onCancel={onCancel}
    >
      <label className="admin-warn__label">
        경고 사유 (회원에게 그대로 보여요)
        <textarea
          value={reason}
          maxLength={REASON_MAX}
          placeholder="예: 문의 게시판에 욕설이 담긴 글을 올렸어요."
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
    </ConfirmModal>
  )
}
