import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAuth } from '../api/authStorage.js'
import { getMyTrips } from '../api/trips.js'
import { CalendarIcon, MapIcon, PinIcon, PlaneIcon, PlusIcon } from '../components/Icons.jsx'
import TripCalendar from '../components/TripCalendar.jsx'
import TripDeleteButton from '../components/TripDeleteButton.jsx'
import TripShareButton from '../components/TripShareButton.jsx'
import { useTripPhoto } from '../lib/regionPhotos.js'
import { placeLabel } from '../lib/tripPlace.js'
import Loading, { Busy } from '../components/Loading.jsx'
import './TripStats.css'

// 여행지 사진. 서버에서 받은 관광지 사진이면 출처(한국관광공사)를 사진 위에 작게 표시한다
function TripPhoto({ trip }) {
  const photo = useTripPhoto(trip)
  return (
    <div className="trip-stats__photo">
      {photo && <img src={photo.src} alt="" aria-hidden="true" loading="lazy" />}
      {photo?.credit && (
        <span className="trip-stats__photo-credit">
          {photo.title ? `${photo.title} · ` : ''}사진: {photo.credit}
        </span>
      )}
    </div>
  )
}

function formatDateRange(startDate, endDate) {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const startLabel = `${start.getFullYear()}.${String(start.getMonth() + 1).padStart(2, '0')}.${String(start.getDate()).padStart(2, '0')}`
  const endLabel = `${String(end.getMonth() + 1).padStart(2, '0')}.${String(end.getDate()).padStart(2, '0')}`
  return `${startLabel} - ${endLabel}`
}

function tripDays(startDate, endDate) {
  const start = new Date(startDate)
  const end = new Date(endDate)
  return Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1
}

function localToday() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

// 목록 필터: 끝나지 않은 여행(종료일이 오늘 이후)을 '다가오는 여행', 끝난 여행을 '지난 여행'으로 본다
const FILTERS = [
  { key: 'all', label: '전체', match: () => true },
  { key: 'upcoming', label: '다가오는 여행', match: (trip, today) => trip.endDate >= today },
  { key: 'past', label: '지난 여행', match: (trip, today) => trip.endDate < today },
  { key: 'sharing', label: '공유 중', match: (trip) => Boolean(trip.shareCode) },
]

export default function TripStats() {
  const auth = getAuth()
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  // 'list': 카드 목록 / 'calendar': 여행 기간이 막대로 이어진 달력
  const [view, setView] = useState('list')

  useEffect(() => {
    let cancelled = false

    getMyTrips()
      .then((data) => {
        if (!cancelled) setTrips(data)
      })
      .catch(() => {
        if (!cancelled) setTrips([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const regionCount = new Set(trips.map((t) => t.region)).size
  const totalDays = trips.reduce((sum, t) => sum + tripDays(t.startDate, t.endDate), 0)

  const today = localToday()
  const activeFilter = FILTERS.find((f) => f.key === filter)
  const visibleTrips = trips.filter((t) => activeFilter.match(t, today))
  const sharingCount = trips.filter((t) => t.shareCode).length

  function updateShareCode(tripId, shareCode) {
    setTrips((prev) => prev.map((trip) => (trip.tripId === tripId ? { ...trip, shareCode } : trip)))
  }

  return (
    <div className="trip-stats">
      <div className="page-head">
        <div>
          <p className="page-eyebrow">MY TRAVEL LOG</p>
          <h1 className="page-title">여행 일정</h1>
          <p className="page-subtitle">{auth?.nickname ?? '내'}님의 국내 여행 기록을 한눈에 확인하세요.</p>
        </div>
        <Link to="/trips/new" className="btn btn-primary">
          <PlusIcon size={16} /> 새 여행 생성하기
        </Link>
      </div>

      <div className="trip-stats__summary">
        <div className="card trip-stats__stat">
          <span className="trip-stats__stat-icon trip-stats__stat-icon--blue"><PlaneIcon size={22} /></span>
          <div>
            <p className="card-label">총 여행 횟수</p>
            <p className="trip-stats__summary-main">{loading ? <Busy busy text="">-</Busy> : trips.length}<span>회</span></p>
          </div>
        </div>
        <div className="card trip-stats__stat">
          <span className="trip-stats__stat-icon trip-stats__stat-icon--green"><PinIcon size={22} /></span>
          <div>
            <p className="card-label">방문한 지역</p>
            <p className="trip-stats__summary-main">{loading ? <Busy busy text="">-</Busy> : regionCount}<span>곳</span></p>
          </div>
        </div>
        <div className="card trip-stats__stat">
          <span className="trip-stats__stat-icon trip-stats__stat-icon--orange"><CalendarIcon size={22} /></span>
          <div>
            <p className="card-label">누적 여행 일수</p>
            <p className="trip-stats__summary-main">{loading ? <Busy busy text="">-</Busy> : totalDays}<span>일</span></p>
          </div>
        </div>
      </div>

      <div className="card trip-stats__list-card">
        <div className="card-head">
          <h2 className="card-title">여행 목록</h2>
          <div className="trip-stats__head-tools">
            <div className="trip-stats__tabs" role="tablist" aria-label="보기 방식">
              {[
                ['list', '목록'],
                ['calendar', '달력'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={view === key}
                  className={`trip-stats__tab${view === key ? ' trip-stats__tab--active' : ''}`}
                  onClick={() => setView(key)}
                >
                  {label}
                </button>
              ))}
            </div>
            {view === 'list' && (
              <div className="trip-stats__tabs" role="tablist" aria-label="여행 목록 필터">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    role="tab"
                    aria-selected={filter === f.key}
                    className={`trip-stats__tab${filter === f.key ? ' trip-stats__tab--active' : ''}`}
                    onClick={() => setFilter(f.key)}
                  >
                    {f.label}
                    {f.key === 'sharing' && sharingCount > 0 && ` ${sharingCount}`}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {loading && <Loading />}

        {!loading && view === 'calendar' && <TripCalendar trips={trips} />}

        {view === 'list' && !loading && visibleTrips.length === 0 && (
          <div className="empty-state">
            <span className="empty-state__icon"><MapIcon size={24} /></span>
            <p className="empty-state__title">
              {trips.length === 0 ? '아직 등록된 여행이 없어요' : `${activeFilter.label} 목록이 비어 있어요`}
            </p>
            <p className="empty-state__desc">
              {trips.length === 0
                ? '첫 여행을 만들면 일정과 통계가 여기에 쌓여요.'
                : '다른 탭에서 전체 여행을 확인해 보세요.'}
            </p>
            {trips.length === 0 && (
              <Link to="/trips/new" className="btn btn-primary btn-sm">
                <PlusIcon size={14} /> 새 여행 생성하기
              </Link>
            )}
          </div>
        )}

        {view === 'list' && visibleTrips.length > 0 && (
          <div className="trip-stats__grid">
            {visibleTrips.map((t) => (
              <div key={t.tripId} className="trip-stats__place">
                <Link to={`/schedule/${t.tripId}`} className="trip-stats__link">
                  <TripPhoto trip={t} />
                  {t.shareCode && <span className="trip-stats__shared-badge">● 공유 중</span>}
                  <div className="trip-stats__place-body">
                    <div className="trip-stats__place-header">
                      <p className="trip-stats__place-name">{t.title}</p>
                      <span className="trip-stats__place-date">{formatDateRange(t.startDate, t.endDate)}</span>
                    </div>
                    <p className="trip-stats__place-desc">{placeLabel(t)}</p>
                  </div>
                </Link>
                <div className="trip-stats__place-actions">
                  <TripShareButton
                    tripId={t.tripId}
                    initialShareCode={t.shareCode}
                    compact
                    onChange={(code) => updateShareCode(t.tripId, code)}
                  />
                  <TripDeleteButton
                    compact
                    tripId={t.tripId}
                    title={t.title}
                    onDeleted={(id) => setTrips((prev) => prev.filter((trip) => trip.tripId !== id))}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
