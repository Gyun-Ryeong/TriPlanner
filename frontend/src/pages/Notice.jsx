import { useEffect, useState } from 'react'
import { getAuth } from '../api/authStorage.js'
import { createNotice, deleteNotice, getNotices, updateNotice } from '../api/content.js'
import ConfirmModal from '../components/ConfirmModal.jsx'
import Loading, { Busy } from '../components/Loading.jsx'
import './Support.css'

const TITLE_MAX = 100
const BODY_MAX = 5000

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// 관리자: 공지 쓰기·고치기 칸. initial 이 없으면 새 공지
function NoticeForm({ initial, onSaved, onCancel }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [body, setBody] = useState(initial?.body ?? '')
  const [noticeDate, setNoticeDate] = useState(initial?.noticeDate ?? today())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const ready = title.trim() && body.trim() && noticeDate && !saving

  async function handleSubmit(e) {
    e.preventDefault()
    if (!ready) return
    setSaving(true)
    setError('')
    try {
      const data = { title: title.trim(), body: body.trim(), noticeDate }
      onSaved(initial ? await updateNotice(initial.noticeId, data) : await createNotice(data))
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <form className="content-form" onSubmit={handleSubmit}>
      <label className="contact-field">
        제목
        <input type="text" value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label className="contact-field">
        내용 <span className="contact-hint">빈 줄을 넣으면 문단이 나뉘어요</span>
        <textarea value={body} maxLength={BODY_MAX} onChange={(e) => setBody(e.target.value)} required />
      </label>
      <label className="contact-field content-form__date">
        게시일
        <input type="date" value={noticeDate} onChange={(e) => setNoticeDate(e.target.value)} required />
      </label>
      {error && <p className="contact-error" role="alert">{error}</p>}
      <div className="content-form__actions">
        <button type="submit" className="contact-submit contact-submit--small" disabled={!ready}>
          <Busy busy={saving} text="저장하는 중…">{initial ? '수정 저장' : '공지 올리기'}</Busy>
        </button>
        <button type="button" className="inquiry-admin-btn" onClick={onCancel} disabled={saving}>취소</button>
      </div>
    </form>
  )
}

// 공지사항: 누구나 본다. 관리자는 새 공지를 올리고 각 공지를 고치거나 지운다
export default function Notice() {
  const admin = Boolean(getAuth()?.admin)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    window.scrollTo(0, 0)
    getNotices()
      .then(setItems)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  // 게시일이 바뀔 수 있어서 저장할 때마다 다시 정렬한다 (최근 게시일 먼저)
  function sortNotices(list) {
    return [...list].sort((a, b) => b.noticeDate.localeCompare(a.noticeDate) || b.noticeId - a.noticeId)
  }

  async function handleDelete() {
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteNotice(deleteTarget.noticeId)
      setItems((prev) => prev.filter((n) => n.noticeId !== deleteTarget.noticeId))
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
          <p className="page-eyebrow">NOTICE</p>
          <h1 className="page-title">공지사항</h1>
          <p className="page-subtitle">서비스 변경과 운영 소식을 알려 드려요.</p>
        </div>
        {admin && !adding && (
          <button type="button" className="contact-submit contact-submit--small" onClick={() => setAdding(true)}>
            새 공지
          </button>
        )}
      </div>

      {adding && (
        <div className="card content-new">
          <h2 className="contact-mine__title">새 공지</h2>
          <NoticeForm
            onSaved={(saved) => {
              setItems((prev) => sortNotices([saved, ...prev]))
              setAdding(false)
            }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      <div className="card">
        {loading && <Loading compact />}
        {error && <p className="contact-error">공지사항을 불러오지 못했어요. ({error})</p>}
        {!loading && !error && items.length === 0 && <p className="contact-hint">아직 공지가 없어요.</p>}
        <ul className="support-list">
          {items.map((n, i) => (
            <li key={n.noticeId}>
              <details className="support-item" open={i === 0 || editingId === n.noticeId}>
                <summary>
                  <span className="support-item__title">{n.title}</span>
                  <time className="support-item__date" dateTime={n.noticeDate}>{n.noticeDate.replaceAll('-', '.')}</time>
                  {admin && (
                    <span className="inquiry-admin-tools">
                      <button
                        type="button"
                        className="inquiry-admin-btn"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setEditingId(n.noticeId)
                        }}
                      >
                        수정
                      </button>
                      <button
                        type="button"
                        className="inquiry-admin-btn"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setDeleteError('')
                          setDeleteTarget(n)
                        }}
                      >
                        삭제
                      </button>
                    </span>
                  )}
                  <span className="support-item__chevron" aria-hidden="true" />
                </summary>
                <div className="support-item__body">
                  {editingId === n.noticeId ? (
                    <NoticeForm
                      initial={n}
                      onSaved={(saved) => {
                        setItems((prev) => sortNotices(prev.map((x) => (x.noticeId === saved.noticeId ? saved : x))))
                        setEditingId(null)
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    n.body.split(/\n\s*\n/).map((p, idx) => (
                      <p key={idx} className="inquiry-text">{p}</p>
                    ))
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>

      {deleteTarget && (
        <ConfirmModal
          title="공지를 삭제할까요?"
          message={`'${deleteTarget.title}' 공지를 지워요. 되돌릴 수 없어요.`}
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
