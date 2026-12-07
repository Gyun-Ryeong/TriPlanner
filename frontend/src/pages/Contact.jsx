import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { answerAdminInquiry, deleteAdminInquiry } from '../api/admin.js'
import { getAuth } from '../api/authStorage.js'
import { createInquiry, getInquiryBoard, unlockInquiry } from '../api/inquiries.js'
import AdminWarnModal from '../components/AdminWarnModal.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'
import Loading, { Busy } from '../components/Loading.jsx'
import { INQUIRY_STATUS, formatInquiryDate } from '../lib/inquiryFormat.js'
import { CONTACT_EMAIL } from '../lib/privacyPolicy.js'
import { CONTACT_TOPICS } from '../lib/supportContent.js'
import './Support.css'

// 길이 제한은 백엔드 InquiryRequest·InquiryService 와 같은 값
const TITLE_MAX = 80
const BODY_MAX = 2000
const PASSWORD_MIN = 4
const PASSWORD_MAX = 20

function LockIcon() {
  return (
    <svg className="inquiry-lock" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

// 펼친 문의의 본문과 답변
function InquiryDetail({ item }) {
  return (
    <>
      <p className="inquiry-text">{item.content}</p>
      {item.answer ? (
        <div className="inquiry-answer">
          <p className="inquiry-answer__head">운영팀 답변 · {formatInquiryDate(item.answeredAt)}</p>
          <p className="inquiry-text">{item.answer}</p>
        </div>
      ) : (
        <p className="contact-hint">운영팀이 확인 중이에요. 답변이 달리면 여기에서 볼 수 있어요.</p>
      )}
    </>
  )
}

// 비공개 문의: 작성자만 비밀번호를 넣어 연다 (연 내용은 이 화면에만 두고 저장하지 않는다)
function UnlockForm({ item, onUnlocked }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!item.mine) {
    return <p className="contact-hint">비공개 문의예요. 작성자와 운영팀만 볼 수 있어요.</p>
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!password) return
    setBusy(true)
    setError('')
    try {
      onUnlocked(await unlockInquiry(item.inquiryId, password))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="inquiry-unlock" onSubmit={handleSubmit}>
      <label className="contact-field">
        문의를 쓸 때 정한 비밀번호
        <input
          type="password"
          value={password}
          maxLength={PASSWORD_MAX}
          autoComplete="off"
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      {error && <p className="contact-error" role="alert">{error}</p>}
      <button type="submit" className="contact-submit contact-submit--small" disabled={!password || busy}>
        <Busy busy={busy} text="확인하는 중…">열기</Busy>
      </button>
    </form>
  )
}

// 관리자 답변칸: 저장하면 '답변 완료'가 되고, 이미 답변한 글은 답변을 고친다
function AdminAnswerForm({ item, onSaved }) {
  const [draft, setDraft] = useState(item.answer ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const changed = draft.trim() && draft.trim() !== (item.answer ?? '')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!changed) return
    setSaving(true)
    setError('')
    try {
      onSaved(await answerAdminInquiry(item.inquiryId, draft.trim()))
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="inquiry-admin-answer" onSubmit={handleSubmit}>
      <label className="contact-field">
        {item.answer ? '답변 고치기' : '답변 쓰기'}
        <textarea
          value={draft}
          maxLength={BODY_MAX}
          placeholder="작성자와 (공개 글이면) 모든 이용자에게 보이는 답변이에요."
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      {error && <p className="contact-error" role="alert">{error}</p>}
      <button type="submit" className="contact-submit contact-submit--small" disabled={!changed || saving}>
        <Busy busy={saving} text="저장하는 중…">답변 저장</Busy>
      </button>
    </form>
  )
}

// 문의 게시판: 누구나 본다. 비공개 문의는 자물쇠와 함께 제목이 가려진다
function InquiryBoard({ items, loading, error, loggedIn, admin, onUnlocked, onAnswered, onWarn, onDelete }) {
  const [mineOnly, setMineOnly] = useState(false)
  if (loading) return <Loading compact />
  if (error) return <p className="contact-error">{error}</p>

  const shown = mineOnly ? items.filter((it) => it.mine) : items

  return (
    <>
      {loggedIn && (
        <label className="inquiry-filter">
          <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />
          내 문의만 보기
        </label>
      )}
      {shown.length === 0 ? (
        <p className="contact-hint">{mineOnly ? '아직 남긴 문의가 없어요.' : '아직 등록된 문의가 없어요.'}</p>
      ) : (
        <ul className="support-list">
          {shown.map((it) => {
            const status = INQUIRY_STATUS[it.status] ?? INQUIRY_STATUS.WAITING
            return (
              <li key={it.inquiryId}>
                <details className="support-item">
                  <summary>
                    <span className={`badge ${status.badge}`}>{status.label}</span>
                    <span className="support-item__title">
                      {it.privateInquiry && <LockIcon />}
                      {it.locked ? '비공개 문의입니다' : `[${it.topic}] ${it.title}`}
                      {it.mine && <span className="inquiry-mine">내 글</span>}
                    </span>
                    <span className="support-item__date">
                      {admin ? `${it.authorNickname} (${it.authorEmail})` : it.authorMasked} · {formatInquiryDate(it.createdAt).slice(0, 10)}
                    </span>
                    {admin && (
                      // 버튼을 눌러도 글이 펼쳐지거나 접히지 않게 막는다
                      <span className="inquiry-admin-tools">
                        <button
                          type="button"
                          className="inquiry-admin-btn"
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            onWarn(it)
                          }}
                        >
                          경고
                        </button>
                        <button
                          type="button"
                          className="inquiry-admin-btn"
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            onDelete(it)
                          }}
                        >
                          삭제
                        </button>
                      </span>
                    )}
                    <span className="support-item__chevron" aria-hidden="true" />
                  </summary>
                  <div className="support-item__body">
                    {it.locked ? <UnlockForm item={it} onUnlocked={onUnlocked} /> : <InquiryDetail item={it} />}
                    {admin && !it.locked && (
                      <AdminAnswerForm key={it.answeredAt ?? 'new'} item={it} onSaved={onAnswered} />
                    )}
                  </div>
                </details>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

// 문의하기: 로그인한 회원이 공개/비공개로 문의를 남기고(DB inquiry), 관리자가 관리자 화면에서 답변한다
export default function Contact() {
  const auth = getAuth()
  const [topic, setTopic] = useState(CONTACT_TOPICS[0])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [password, setPassword] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [sent, setSent] = useState(false)
  const [board, setBoard] = useState([])
  const [boardLoading, setBoardLoading] = useState(true)
  const [boardError, setBoardError] = useState('')
  const isAdmin = Boolean(auth?.admin)
  const [warnTarget, setWarnTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [adminNotice, setAdminNotice] = useState('')

  useEffect(() => {
    window.scrollTo(0, 0)
    let cancelled = false
    getInquiryBoard()
      .then((data) => {
        if (!cancelled) setBoard(data)
      })
      .catch((err) => {
        if (!cancelled) setBoardError(err.message)
      })
      .finally(() => {
        if (!cancelled) setBoardLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const passwordOk = !isPrivate || (password.trim() && password.length >= PASSWORD_MIN)
  const ready = title.trim() && body.trim() && passwordOk && !sending

  function clearSent() {
    setSent(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!ready) return
    setSending(true)
    setSendError('')
    try {
      const saved = await createInquiry({
        topic,
        title: title.trim(),
        content: body.trim(),
        privateInquiry: isPrivate,
        password,
      })
      // 방금 쓴 글은 내 화면에서 바로 보이게 연 상태로 맨 위에 둔다
      setBoard((prev) => [saved, ...prev])
      setTitle('')
      setBody('')
      setPassword('')
      setSent(true)
    } catch (err) {
      setSendError(err.message)
    } finally {
      setSending(false)
    }
  }

  // 비밀번호로 연 글, 관리자가 답변한 글을 목록에서 바꿔 끼운다
  function replaceItem(updated) {
    setBoard((prev) => prev.map((it) => (it.inquiryId === updated.inquiryId ? updated : it)))
  }

  function openWarn(item) {
    setAdminNotice('')
    setWarnTarget({
      userId: item.authorId,
      label: `${item.authorNickname} (${item.authorEmail})`,
      warningCount: null,
      defaultReason: `문의 게시판 글 '${item.title}'이(가) 운영 정책에 맞지 않아요.`.slice(0, 200),
    })
  }

  function handleWarned(result) {
    setAdminNotice(result.withdrawn
      ? `경고 ${result.warningCount}회가 쌓여 회원을 강제 탈퇴 처리했어요. 관리자 화면의 회원 목록에서 복구할 수 있어요.`
      : `경고했어요. 이 회원의 경고는 ${result.warningCount}/${result.warningLimit}회예요.`)
    setWarnTarget(null)
  }

  async function handleDelete() {
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteAdminInquiry(deleteTarget.inquiryId)
      setBoard((prev) => prev.filter((it) => it.inquiryId !== deleteTarget.inquiryId))
      setAdminNotice('문의 글을 삭제했어요.')
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="support">
      <div className="page-head">
        <div>
          <p className="page-eyebrow">CONTACT</p>
          <h1 className="page-title">문의하기</h1>
          <p className="page-subtitle">궁금한 점이나 불편한 점을 남겨 주세요. 공개 문의는 다른 이용자도 함께 볼 수 있어요.</p>
        </div>
      </div>

      <div className="contact-grid">
        {auth ? (
          <form className="card contact-form" onSubmit={handleSubmit}>
            <label className="contact-field">
              문의 유형
              <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                {CONTACT_TOPICS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>

            <label className="contact-field">
              제목
              <input
                type="text"
                value={title}
                maxLength={TITLE_MAX}
                placeholder="예: 챗봇 일정이 저장되지 않아요"
                onChange={(e) => {
                  setTitle(e.target.value)
                  clearSent()
                }}
                required
              />
            </label>

            <label className="contact-field">
              내용
              <textarea
                value={body}
                maxLength={BODY_MAX}
                placeholder="언제, 어느 화면에서, 무엇을 했을 때 생긴 일인지 적어 주시면 빠르게 확인할 수 있어요."
                onChange={(e) => {
                  setBody(e.target.value)
                  clearSent()
                }}
                required
              />
              <span className="contact-count">{body.length} / {BODY_MAX}</span>
            </label>

            <fieldset className="contact-visibility">
              <legend>공개 여부</legend>
              <label>
                <input type="radio" name="visibility" checked={!isPrivate} onChange={() => setIsPrivate(false)} />
                공개 <span className="contact-hint">누구나 볼 수 있어요</span>
              </label>
              <label>
                <input type="radio" name="visibility" checked={isPrivate} onChange={() => setIsPrivate(true)} />
                비공개 <span className="contact-hint">나와 운영팀만 볼 수 있어요</span>
              </label>
            </fieldset>

            {isPrivate && (
              <label className="contact-field">
                비공개 비밀번호 ({PASSWORD_MIN}~{PASSWORD_MAX}자)
                <input
                  type="password"
                  value={password}
                  maxLength={PASSWORD_MAX}
                  autoComplete="new-password"
                  placeholder="이 문의를 다시 열 때 입력해요"
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <span className="contact-hint">로그인 비밀번호와 다르게 정해 주세요. 잊어버리면 운영팀에 메일로 요청해 주세요.</span>
              </label>
            )}

            <p className="contact-hint">
              비밀번호나 주민등록번호 같은 민감한 정보는 내용에 적지 마세요. 공개 문의에는 닉네임이 '홍**'처럼 가려져 보여요.
            </p>

            {sendError && <p className="contact-error" role="alert">{sendError}</p>}
            {sent && <p className="contact-done" role="status">문의를 접수했어요. 아래 문의 게시판에서 답변을 확인할 수 있어요.</p>}

            <button type="submit" className="contact-submit" disabled={!ready}>
              <Busy busy={sending} text="보내는 중…">문의 보내기</Busy>
            </button>
          </form>
        ) : (
          <div className="card contact-form">
            <h2 className="contact-login__title">로그인 후 문의할 수 있어요</h2>
            <p className="contact-hint">
              문의와 답변을 회원 계정에 저장해서 나중에 이 화면에서 답변을 확인할 수 있게 해요. 아래 공개 문의는 로그인하지 않아도 볼 수 있어요.
            </p>
            <Link to="/login" className="contact-submit">로그인하기</Link>
          </div>
        )}

        <aside className="card contact-side">
          <h2>운영팀 연락처</h2>
          <p>신구대학교 Team.김이상궁</p>
          <p>
            이메일:{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
          <p className="contact-hint">
            로그인할 수 없거나 개인정보 열람·정정·삭제를 요청할 때는 위 주소로 메일을 보내 주세요.
          </p>
          <p className="contact-hint">
            먼저 <Link to="/faq">자주 묻는 질문</Link>을 확인해 보세요.
          </p>
        </aside>
      </div>

      <section className="card contact-mine" aria-labelledby="contact-board-title">
        <h2 id="contact-board-title" className="contact-mine__title">문의 게시판</h2>
        {isAdmin && (
          <p className="contact-hint">관리자로 보고 있어요. 비공개 글도 모두 보이고, 글을 펼치면 답변을 쓸 수 있어요.</p>
        )}
        {adminNotice && <p className="contact-done" role="status">{adminNotice}</p>}
        <InquiryBoard
          items={board}
          loading={boardLoading}
          error={boardError}
          loggedIn={Boolean(auth)}
          admin={isAdmin}
          onUnlocked={replaceItem}
          onAnswered={replaceItem}
          onWarn={openWarn}
          onDelete={(it) => {
            setAdminNotice('')
            setDeleteError('')
            setDeleteTarget(it)
          }}
        />
      </section>

      {warnTarget && (
        <AdminWarnModal
          target={warnTarget}
          defaultReason={warnTarget.defaultReason}
          onDone={handleWarned}
          onCancel={() => setWarnTarget(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title="문의 글을 삭제할까요?"
          message={`'${deleteTarget.title}' 글과 답변을 지워요. 되돌릴 수 없어요.`}
          confirmLabel="삭제"
          busyLabel="삭제 중..."
          danger
          busy={deleting}
          error={deleteError}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}
