import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import { signup } from '../api/auth.js'
import ConsentFields from '../components/ConsentFields.jsx'
import { CONSENT_ITEMS, EMPTY_CONSENTS } from '../lib/consentTexts.js'
import { formatPhone } from '../lib/phoneFormat.js'
import { Busy } from '../components/Loading.jsx'
import './auth-form.css'

export default function Signup() {
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [consents, setConsents] = useState(EMPTY_CONSENTS)

  const requiredAgreed = CONSENT_ITEMS.every((item) => !item.required || consents[item.key])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다.')
      return
    }
    if (!requiredAgreed) {
      setError('필수 약관에 동의해 주세요.')
      return
    }

    setSubmitting(true)
    try {
      await signup({ email, password, nickname, phone: phone.trim(), consents })
      navigate('/login', { state: { signedUp: true } })
    } catch (err) {
      setError(err.message ?? '회원가입에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card auth-card--wide">
        <p className="auth-card__eyebrow">START YOUR TRIP</p>
        <h2>여행을 시작해볼까요?</h2>
        <p className="auth-card__subtitle">기본 정보를 입력하고 나만의 여행을 시작하세요.</p>

        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="name">이름<span className="auth-required" aria-hidden="true">*</span></label>
            <input
              id="name"
              type="text"
              placeholder="이름을 입력해주세요"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="email">이메일 주소<span className="auth-required" aria-hidden="true">*</span></label>
            <input
              id="email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="phone">전화번호 (선택)</label>
            <input
              id="phone"
              type="tel"
              placeholder="010-1234-5678"
              inputMode="numeric"
              maxLength={13}
              value={phone}
              onChange={(e) => setPhone(formatPhone(e.target.value))}
            />
          </div>

          <div className="auth-field-row">
            <div className="auth-field">
              <label htmlFor="password">비밀번호<span className="auth-required" aria-hidden="true">*</span></label>
              <input
                id="password"
                type="password"
                placeholder="영문, 숫자 포함 8자 이상"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="passwordConfirm">비밀번호 확인<span className="auth-required" aria-hidden="true">*</span></label>
              <input
                id="passwordConfirm"
                type="password"
                placeholder="비밀번호를 다시 입력해주세요"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                required
              />
            </div>
          </div>

          <ConsentFields consents={consents} onChange={setConsents} />

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="auth-submit" disabled={submitting || !requiredAgreed}>
            <Busy busy={submitting} text="가입 중...">회원가입</Busy>
          </button>
        </form>

        <p className="auth-switch">
          이미 계정이 있으신가요? <Link to="/login">로그인</Link>
        </p>
      </div>
    </AuthLayout>
  )
}
