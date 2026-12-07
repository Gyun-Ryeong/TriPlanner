import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAuth } from '../api/authStorage.js'
import { updateTerms } from '../api/content.js'
import ConfirmModal from '../components/ConfirmModal.jsx'
import Loading from '../components/Loading.jsx'
import useTermsText, { splitArticles } from '../lib/useTermsText.js'
import './Privacy.css'
import './Support.css'

const TERMS_MAX = 50000

// 이용약관: 회원가입 동의 화면과 같은 문구(DB site_document 'terms')를 보여 준다.
// 관리자는 '약관 수정'으로 전체 문구를 고친다. 문단은 빈 줄로 나누고 '제N조(제목) 내용' 형식이면 조 제목으로 보인다
export default function Terms() {
  const admin = Boolean(getAuth()?.admin)
  const [terms, setTerms] = useTermsText()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  function startEdit() {
    setDraft(terms.text)
    setError('')
    setEditing(true)
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      const saved = await updateTerms(draft.trim())
      setTerms(saved.content, saved.updatedAt)
      setConfirming(false)
      setEditing(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const changed = draft.trim() && draft.trim() !== terms.text

  return (
    <div className="support">
      <div className="page-head">
        <div>
          <p className="page-eyebrow">TERMS OF SERVICE</p>
          <h1 className="page-title">서비스 이용약관</h1>
          <p className="page-subtitle">
            회원가입 때 동의하는 약관과 같은 내용입니다.
            {terms.updatedAt && ` 마지막 수정 ${terms.updatedAt.slice(0, 10).replaceAll('-', '.')}`}
          </p>
        </div>
        {admin && !editing && !terms.loading && (
          <button type="button" className="contact-submit contact-submit--small" onClick={startEdit}>
            약관 수정
          </button>
        )}
      </div>

      <div className="card">
        {terms.loading && <Loading compact />}
        {terms.failed && <p className="contact-hint">서버에 연결하지 못해 기본 약관을 보여 드려요.</p>}

        {editing ? (
          <div className="content-form">
            <label className="contact-field">
              약관 전체 문구
              <span className="contact-hint">빈 줄로 조를 나누고, '제N조(제목) 내용' 형식으로 쓰면 조 제목으로 보여요.</span>
              <textarea
                className="content-form__terms"
                value={draft}
                maxLength={TERMS_MAX}
                onChange={(e) => setDraft(e.target.value)}
              />
            </label>
            <div className="content-form__actions">
              <button
                type="button"
                className="contact-submit contact-submit--small"
                disabled={!changed}
                onClick={() => {
                  setError('')
                  setConfirming(true)
                }}
              >
                수정 저장
              </button>
              <button type="button" className="inquiry-admin-btn" onClick={() => setEditing(false)}>취소</button>
            </div>
          </div>
        ) : (
          !terms.loading && (
            <>
              {splitArticles(terms.text).map((a, i) => (
                <section key={a.title || i} className="privacy__section">
                  {a.title && <h2 className="privacy__title">{a.title}</h2>}
                  <p className="privacy__text inquiry-text">{a.text}</p>
                </section>
              ))}
              <p className="privacy__text">
                개인정보 처리에 관한 내용은 <Link to="/privacy" className="privacy__link">개인정보 처리방침</Link>을 따릅니다.
              </p>
            </>
          )
        )}
      </div>

      {confirming && (
        <ConfirmModal
          title="이용약관을 바꿀까요?"
          message={'저장하면 이용약관 화면과 회원가입 동의 화면에 바로 반영돼요.\n이미 가입한 회원에게 알릴 수 있게 공지사항도 함께 올려 주세요.'}
          confirmLabel="저장"
          busyLabel="저장 중..."
          busy={saving}
          error={error}
          onConfirm={handleSave}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  )
}
