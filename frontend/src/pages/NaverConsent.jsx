import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import ConsentFields from '../components/ConsentFields.jsx'
import { naverSignup } from '../api/auth.js'
import { saveAuth } from '../api/authStorage.js'
import { CONSENT_ITEMS, EMPTY_CONSENTS } from '../lib/consentTexts.js'
import { Busy } from '../components/Loading.jsx'
import './auth-form.css'

// 네이버로 처음 로그인하면 서버가 여기로 보낸다. 필수 약관에 동의해야 계정이 만들어진다
export default function NaverConsent() {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const params = new URLSearchParams(hash.slice(1))
  const signupToken = params.get('token')

  const [consents, setConsents] = useState(EMPTY_CONSENTS)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const requiredAgreed = CONSENT_ITEMS.every((item) => !item.required || consents[item.key])

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting || !requiredAgreed) return
    setError('')
    setSubmitting(true)
    try {
      saveAuth(await naverSignup({ signupToken, consents }))
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message ?? '가입에 실패했습니다.')
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card auth-card--wide">
        <p className="auth-card__eyebrow">NAVER LOGIN</p>
        <h2>약관에 동의해 주세요</h2>

        {signupToken ? (
          <>
            <p className="auth-card__subtitle">
              네이버에서 전달받은 아래 정보로 계정을 만듭니다. 비밀번호와 전화번호는 받지 않습니다.
              <br />
              이메일: {params.get('email')}
              <br />
              닉네임: {params.get('nickname')}
            </p>

            <form onSubmit={handleSubmit}>
              <ConsentFields consents={consents} onChange={setConsents} />

              {error && <p className="auth-error">{error}</p>}

              <button type="submit" className="auth-submit" disabled={submitting || !requiredAgreed}>
                <Busy busy={submitting} text="처리 중...">동의하고 시작하기</Busy>
              </button>
            </form>
          </>
        ) : (
          <p className="auth-card__subtitle">네이버 로그인 정보가 없습니다. 로그인 화면에서 다시 시도해 주세요.</p>
        )}

        <p className="auth-switch">
          <Link to="/login">로그인 화면으로 돌아가기</Link>
        </p>
      </div>
    </AuthLayout>
  )
}
