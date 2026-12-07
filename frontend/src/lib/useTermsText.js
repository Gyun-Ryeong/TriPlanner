import { useEffect, useState } from 'react'
import { getTerms } from '../api/content.js'
import { CONSENT_ITEMS } from './consentTexts.js'

// 기본 문구: DB(site_document 'terms')의 처음 내용과 같다. 서버에 연결하지 못할 때만 쓴다
export const DEFAULT_TERMS_TEXT = CONSENT_ITEMS.find((item) => item.key === 'terms').text

// 관리자가 고친 이용약관 문구를 불러온다. 이용약관 화면과 회원가입 동의 화면이 같이 써서 두 곳의 문구가 항상 같다
export default function useTermsText() {
  const [state, setState] = useState({ text: DEFAULT_TERMS_TEXT, updatedAt: null, loading: true, failed: false })

  useEffect(() => {
    let cancelled = false
    getTerms()
      .then((doc) => {
        if (!cancelled) setState({ text: doc.content, updatedAt: doc.updatedAt, loading: false, failed: false })
      })
      .catch(() => {
        if (!cancelled) setState((prev) => ({ ...prev, loading: false, failed: true }))
      })
    return () => {
      cancelled = true
    }
  }, [])

  return [state, (text, updatedAt) => setState({ text, updatedAt, loading: false, failed: false })]
}

// '제1조(목적) 내용' 문단 → [{ title: '제1조(목적)', text: '내용' }]
export function splitArticles(text) {
  return text.split(/\n\s*\n/).filter((p) => p.trim()).map((para) => {
    const m = para.trim().match(/^(제\d+조\([^)]+\))\s*([\s\S]*)$/)
    return m ? { title: m[1], text: m[2] } : { title: '', text: para.trim() }
  })
}
