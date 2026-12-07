import { useState } from 'react'
import { CONSENT_ITEMS, CONSENT_NOTE } from '../lib/consentTexts.js'
import useTermsText from '../lib/useTermsText.js'

// 약관 동의 영역 (이메일 회원가입과 네이버 첫 로그인 동의 화면이 같이 쓴다). 스타일은 pages/auth-form.css
export default function ConsentFields({ consents, onChange }) {
  const [openConsent, setOpenConsent] = useState(null)
  // 서비스 이용약관은 관리자가 고친 최신 문구(이용약관 화면과 같은 문구)를 보여 준다
  const [{ text: termsText }] = useTermsText()
  const allChecked = CONSENT_ITEMS.every((item) => consents[item.key])

  function handleToggleAll(e) {
    onChange(Object.fromEntries(CONSENT_ITEMS.map((item) => [item.key, e.target.checked])))
  }

  return (
    <fieldset className="auth-consent">
      <legend className="auth-consent__legend">약관 동의</legend>

      <label className="auth-consent__all">
        <input type="checkbox" checked={allChecked} onChange={handleToggleAll} />
        <span>전체 동의 (선택 항목 포함)</span>
      </label>

      {CONSENT_ITEMS.map((item) => (
        <div key={item.key} className="auth-consent__item">
          <div className="auth-consent__row">
            <label>
              <input
                type="checkbox"
                checked={consents[item.key]}
                onChange={(e) => onChange({ ...consents, [item.key]: e.target.checked })}
              />
              <span className={`auth-consent__tag ${item.required ? 'auth-consent__tag--required' : ''}`}>
                {item.required ? '필수' : '선택'}
              </span>
              <span>{item.label}</span>
            </label>
            <button
              type="button"
              className="auth-consent__view"
              aria-expanded={openConsent === item.key}
              onClick={() => setOpenConsent((prev) => (prev === item.key ? null : item.key))}
            >
              {openConsent === item.key ? '접기' : '보기'}
            </button>
          </div>
          {openConsent === item.key && (
            <p className="auth-consent__text">{item.key === 'terms' ? termsText : item.text}</p>
          )}
        </div>
      ))}

      <p className="auth-consent__note">{CONSENT_NOTE}</p>
    </fieldset>
  )
}
