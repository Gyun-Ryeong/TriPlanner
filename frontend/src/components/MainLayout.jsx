import { useEffect, useReducer } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { AUTH_CHANGED_EVENT, getAuth, clearAuth } from '../api/authStorage.js'
import AlertBell from './AlertBell.jsx'
import ChatbotWidget from './ChatbotWidget.jsx'
import DemoAlertToggle from './DemoAlertToggle.jsx'
import TripAlertsProvider from './TripAlertsProvider.jsx'
import UserMenu from './UserMenu.jsx'
import WarningBanner from './WarningBanner.jsx'
import './MainLayout.css'

const NAV_ITEMS = [
  { to: '/', label: '홈', end: true },
  { to: '/mytrips/stats', label: '여행 일정', end: true },
  { to: '/chatbot', label: '여행 챗봇' },
  { to: '/festivals', label: '축제 달력' },
  { to: '/alerts', label: '실시간 알림' },
]

const ADMIN_NAV_ITEM = { to: '/admin', label: '관리자' }

// 푸터 메뉴. 연결할 화면이 있는 링크만 둔다 (빈 링크 없음)
const FOOTER_COLUMNS = [
  {
    title: '고객지원',
    links: [
      { to: '/notice', label: '공지사항' },
      { to: '/faq', label: '자주 묻는 질문' },
      { to: '/contact', label: '문의하기' },
    ],
  },
  {
    title: '약관',
    links: [
      { to: '/terms', label: '이용약관' },
      { to: '/privacy', label: '개인정보 처리방침' },
    ],
  },
]

export default function MainLayout() {
  const navigate = useNavigate()
  const [, refreshAuth] = useReducer((n) => n + 1, 0)
  const auth = getAuth()

  useEffect(() => {
    window.addEventListener(AUTH_CHANGED_EVENT, refreshAuth)
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, refreshAuth)
  }, [])

  function handleLogout() {
    clearAuth()
    navigate('/login')
  }

  return (
    <TripAlertsProvider token={auth?.token}>
      <div className="layout">
        <header className="app-header">
          <div className="app-header__inner">
            <Link to="/" className="app-header__logo">TriPlanner</Link>

            <nav className="app-header__nav">
              {(auth?.admin ? [...NAV_ITEMS, ADMIN_NAV_ITEM] : NAV_ITEMS).map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    isActive ? 'app-header__link app-header__link--active' : 'app-header__link'
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="app-header__user">
              {auth ? (
                <>
                  <span className="app-header__user-name">{auth.nickname}님</span>
                  <UserMenu onLogout={handleLogout} />
                  <AlertBell />
                </>
              ) : (
                <NavLink to="/login" className="app-header__login-link">로그인</NavLink>
              )}
            </div>
          </div>
        </header>

        <main className="app-content">
          {auth && <WarningBanner userKey={auth.email} />}
          <Outlet />
        </main>

        <footer className="app-footer">
          <div className="app-footer__inner">
            <div className="app-footer__brand">
              <Link to="/" className="app-footer__logo">TriPlanner</Link>
              <p className="app-footer__tagline">
                국내 여행의 모든 순간을 더 안전하고 자유롭게.<br />
                AI 챗봇과 실시간 날씨·특보로 여행을 준비하세요.
              </p>
            </div>

            <nav className="app-footer__links" aria-label="푸터 메뉴">
              {FOOTER_COLUMNS.map((col) => (
                <div key={col.title} className="app-footer__col">
                  <span className="app-footer__col-title">{col.title}</span>
                  {col.links.map((l) => (
                    <Link key={l.to} to={l.to}>
                      {l.label}
                    </Link>
                  ))}
                </div>
              ))}
            </nav>
          </div>

          <div className="app-footer__bottom">
            <p className="app-footer__copyright">
              {auth ? <DemoAlertToggle /> : '©'} 2026 TriPlanner. All rights reserved.
            </p>
          </div>
        </footer>

        {auth && <ChatbotWidget />}
      </div>
    </TripAlertsProvider>
  )
}
