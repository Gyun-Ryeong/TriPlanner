import { useEffect, useState } from 'react'
import { getMyWarnings } from '../api/profile.js'
import './WarningBanner.css'

// 운영 경고를 받은 회원에게 모든 화면 위쪽에 보이는 안내. 경고가 없으면 아무것도 그리지 않는다
// (경고가 3회 쌓이면 탈퇴 처리되어 로그인이 막히므로, 여기서는 1~2회만 보게 된다)
export default function WarningBanner({ userKey }) {
  const [data, setData] = useState(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    getMyWarnings()
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch(() => {
        if (!cancelled) setData(null)
      })
    return () => {
      cancelled = true
    }
  }, [userKey])

  if (!data || data.warnings.length === 0) return null
  const count = data.warnings.length
  const left = Math.max(data.warningLimit - count, 0)

  return (
    <div className="warning-banner" role="alert">
      <div className="warning-banner__row">
        <p className="warning-banner__text">
          운영 정책 위반으로 경고 <strong>{count}회</strong>를 받았어요.
          {left > 0 ? ` 경고가 ${left}회 더 쌓이면 계정이 탈퇴 처리돼요.` : ''}
        </p>
        <button type="button" className="warning-banner__toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? '접기' : '사유 보기'}
        </button>
      </div>
      {open && (
        <ul className="warning-banner__list">
          {data.warnings.map((w) => (
            <li key={w.createdAt}>
              <span className="warning-banner__date">{w.createdAt.slice(0, 10).replaceAll('-', '.')}</span>
              {w.reason}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
