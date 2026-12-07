import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Busy } from './Loading.jsx'
import './ConfirmModal.css'

// 브라우저 기본 confirm 대신 쓰는 공통 확인 창. 열어야 할 때만 렌더링한다.
// danger: 삭제처럼 되돌릴 수 없는 작업은 확인 버튼을 빨갛게 보여준다
// busy: 처리 중에는 버튼을 잠그고 닫히지 않는다. error: 처리에 실패했을 때 창 안에 보여줄 안내
// children: 안내 문장 아래에 넣을 입력칸 (예: 경고 사유). confirmDisabled: 입력이 덜 됐을 때 확인 버튼을 잠근다
export default function ConfirmModal({
  title,
  message,
  confirmLabel = '확인',
  busyLabel = '처리 중...',
  danger = false,
  busy = false,
  error = '',
  confirmDisabled = false,
  children = null,
  onConfirm,
  onCancel,
}) {
  const titleId = useId()
  const messageId = useId()
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  // 키보드 처리를 한 번만 등록하고도 최신 값을 보도록 ref 에 담아 둔다
  const latest = useRef({ busy, onCancel })

  useEffect(() => {
    latest.current = { busy, onCancel }
  })

  // 실수로 Enter 를 눌러도 실행되지 않게 처음에는 '취소'를 고르고, 닫히면 원래 있던 곳으로 돌려보낸다
  useEffect(() => {
    const previous = document.activeElement
    cancelRef.current?.focus()
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])

  // Esc 로 닫고 Tab 은 창 안에서만 돈다.
  // 가장 먼저 받아서 전달을 끊어야 뒤에 있는 챗봇 창 같은 것이 같은 Esc 로 함께 닫히지 않는다
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        if (!latest.current.busy) latest.current.onCancel()
        return
      }
      if (event.key !== 'Tab') return
      event.preventDefault()
      const buttons = [...(dialogRef.current?.querySelectorAll('textarea, input, button:not(:disabled)') ?? [])]
      if (buttons.length === 0) return
      const current = buttons.indexOf(document.activeElement)
      const step = event.shiftKey ? -1 : 1
      const next = current < 0 ? 0 : (current + step + buttons.length) % buttons.length
      buttons[next].focus()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [])

  // body 에 직접 붙여서, 챗봇 작은 창이나 카드 안에서 열어도 화면 맨 위에 보이게 한다
  return createPortal(
    <div
      className="confirm-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel()
      }}
    >
      <div
        ref={dialogRef}
        className="card confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
      >
        <h2 id={titleId} className="confirm-modal__title">{title}</h2>
        <p id={messageId} className="confirm-modal__message">{message}</p>
        {children}
        {error && <p className="confirm-modal__error">{error}</p>}
        <div className="confirm-modal__actions">
          <button ref={cancelRef} type="button" className="btn" disabled={busy} onClick={onCancel}>
            취소
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'confirm-modal__danger' : 'btn-primary'}`}
            disabled={busy || confirmDisabled}
            onClick={onConfirm}
          >
            <Busy busy={busy} text={busyLabel}>{confirmLabel}</Busy>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
