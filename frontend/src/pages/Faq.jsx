import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAuth } from '../api/authStorage.js'
import { createFaq, deleteFaq, getFaqs, updateFaq } from '../api/content.js'
import ConfirmModal from '../components/ConfirmModal.jsx'
import Loading, { Busy } from '../components/Loading.jsx'
import './Support.css'

const QUESTION_MAX = 200
const ANSWER_MAX = 3000
const CATEGORY_MAX = 30

// 묶음(category)별로 모은다. 묶음 순서는 그 묶음의 첫 질문 순서를 따른다
function groupFaqs(items) {
  const groups = []
  for (const it of items) {
    let g = groups.find((x) => x.category === it.category)
    if (!g) groups.push((g = { category: it.category, items: [] }))
    g.items.push(it)
  }
  return groups
}

function sortFaqs(list) {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.faqId - b.faqId)
}

// 관리자: 질문 쓰기·고치기 칸. initial 이 없으면 새 질문 (기본 순서는 맨 뒤)
function FaqForm({ initial, categories, nextOrder, onSaved, onCancel }) {
  const listId = useId()
  const [category, setCategory] = useState(initial?.category ?? categories[0] ?? '')
  const [question, setQuestion] = useState(initial?.question ?? '')
  const [answer, setAnswer] = useState(initial?.answer ?? '')
  const [sortOrder, setSortOrder] = useState(initial?.sortOrder ?? nextOrder)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const ready = category.trim() && question.trim() && answer.trim() && !saving

  async function handleSubmit(e) {
    e.preventDefault()
    if (!ready) return
    setSaving(true)
    setError('')
    try {
      const data = { category: category.trim(), question: question.trim(), answer: answer.trim(), sortOrder: Number(sortOrder) || 0 }
      onSaved(initial ? await updateFaq(initial.faqId, data) : await createFaq(data))
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <form className="content-form" onSubmit={handleSubmit}>
      <div className="content-form__row">
        <label className="contact-field">
          묶음 <span className="contact-hint">새 이름을 쓰면 새 묶음이 생겨요</span>
          <input
            type="text"
            list={listId}
            value={category}
            maxLength={CATEGORY_MAX}
            onChange={(e) => setCategory(e.target.value)}
            required
          />
          <datalist id={listId}>
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label className="contact-field content-form__date">
          순서 <span className="contact-hint">작을수록 위</span>
          <input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </label>
      </div>
      <label className="contact-field">
        질문
        <input type="text" value={question} maxLength={QUESTION_MAX} onChange={(e) => setQuestion(e.target.value)} required />
      </label>
      <label className="contact-field">
        답변
        <textarea value={answer} maxLength={ANSWER_MAX} onChange={(e) => setAnswer(e.target.value)} required />
      </label>
      {error && <p className="contact-error" role="alert">{error}</p>}
      <div className="content-form__actions">
        <button type="submit" className="contact-submit contact-submit--small" disabled={!ready}>
          <Busy busy={saving} text="저장하는 중…">{initial ? '수정 저장' : '질문 추가'}</Busy>
        </button>
        <button type="button" className="inquiry-admin-btn" onClick={onCancel} disabled={saving}>취소</button>
      </div>
    </form>
  )
}

// 자주 묻는 질문: 누구나 본다. 관리자는 질문을 추가하고 각 질문을 고치거나 지운다
export default function Faq() {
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
    getFaqs()
      .then(setItems)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const groups = groupFaqs(items)
  const categories = groups.map((g) => g.category)
  const nextOrder = items.reduce((max, it) => Math.max(max, it.sortOrder), 0) + 10

  async function handleDelete() {
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteFaq(deleteTarget.faqId)
      setItems((prev) => prev.filter((it) => it.faqId !== deleteTarget.faqId))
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
          <p className="page-eyebrow">FAQ</p>
          <h1 className="page-title">자주 묻는 질문</h1>
          <p className="page-subtitle">궁금한 질문을 누르면 답변이 펼쳐져요.</p>
        </div>
        {admin && !adding && (
          <button type="button" className="contact-submit contact-submit--small" onClick={() => setAdding(true)}>
            질문 추가
          </button>
        )}
      </div>

      {adding && (
        <div className="card content-new">
          <h2 className="contact-mine__title">질문 추가</h2>
          <FaqForm
            categories={categories}
            nextOrder={nextOrder}
            onSaved={(saved) => {
              setItems((prev) => sortFaqs([...prev, saved]))
              setAdding(false)
            }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      <div className="card">
        {loading && <Loading compact />}
        {error && <p className="contact-error">질문을 불러오지 못했어요. ({error})</p>}
        {!loading && !error && items.length === 0 && <p className="contact-hint">아직 등록된 질문이 없어요.</p>}
        {groups.map((group) => (
          <section key={group.category} className="support-group" aria-label={group.category}>
            <h2 className="support-group__title">{group.category}</h2>
            <ul className="support-list">
              {group.items.map((item) => (
                <li key={item.faqId}>
                  <details className="support-item" open={editingId === item.faqId || undefined}>
                    <summary>
                      <span className="support-item__mark" aria-hidden="true">Q</span>
                      <span className="support-item__title">{item.question}</span>
                      {admin && (
                        <span className="inquiry-admin-tools">
                          <button
                            type="button"
                            className="inquiry-admin-btn"
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              setEditingId(item.faqId)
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
                              setDeleteTarget(item)
                            }}
                          >
                            삭제
                          </button>
                        </span>
                      )}
                      <span className="support-item__chevron" aria-hidden="true" />
                    </summary>
                    <div className="support-item__body">
                      {editingId === item.faqId ? (
                        <FaqForm
                          initial={item}
                          categories={categories}
                          nextOrder={nextOrder}
                          onSaved={(saved) => {
                            setItems((prev) => sortFaqs(prev.map((x) => (x.faqId === saved.faqId ? saved : x))))
                            setEditingId(null)
                          }}
                          onCancel={() => setEditingId(null)}
                        />
                      ) : (
                        <p className="inquiry-text">{item.answer}</p>
                      )}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="support-footnote">
        찾는 답이 없나요? <Link to="/contact" className="support-link">문의하기</Link>
      </p>

      {deleteTarget && (
        <ConfirmModal
          title="질문을 삭제할까요?"
          message={`'${deleteTarget.question}' 질문을 지워요. 되돌릴 수 없어요.`}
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
