import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createTrip } from '../api/trips.js'
import { getRegionCatalog } from '../api/weather.js'
import BackButton from '../components/BackButton.jsx'
import KoreaMap from '../components/KoreaMap.jsx'
import { Busy } from '../components/Loading.jsx'
import './NewTrip.css'

const REGIONS = [
  { id: 'seoul', name: '서울 특별시', desc: '경복궁, N서울타워, 한강공원 고층 도시 투어' },
  { id: 'gi', name: '경기도 / 인천', desc: '수원화성, 에버랜드, 송도 센트럴파크 근교 쉼터' },
  { id: 'gangwon', name: '강원도', desc: '설악산, 경포대 해변, 커피거리 자연 힐링' },
  { id: 'chungcheong', name: '충청도', desc: '태안 신두리 사구, 안면도, 단양 국립공원 역사 기행' },
  { id: 'jeolla', name: '전라도', desc: '전주 한옥마을, 순천만 국가정원, 여수 밤바다' },
  { id: 'gyeongsang', name: '경상도', desc: '경주 첨성대, 부산 해운대 해수욕장, 해운대 해변열차' },
  { id: 'jeju', name: '제주도', desc: '한라산 백록담, 올레길 코스, 곽지 해수욕장 푸른 바다' },
]

// 세부 지역 선택에서 '직접 입력'을 고른 상태 (목록에 없는 시·군: 성남, 곡성 등)
const CUSTOM_CITY = '__custom__'

function todayPlus(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

export default function NewTrip() {
  const [selected, setSelected] = useState('jeju')
  // 세부 지역(시): 빈 값이면 권역 전체, CUSTOM_CITY 면 customCity 에 직접 입력. 권역을 바꾸면 다시 비운다
  const [city, setCity] = useState('')
  const [customCity, setCustomCity] = useState('')
  // 권역 id -> 그 아래 도시 이름들 (못 받아 오면 세부 지역 선택만 숨긴다)
  const [cityOptions, setCityOptions] = useState({})
  const [title, setTitle] = useState('')
  const [startDate, setStartDate] = useState(todayPlus(0))
  const [endDate, setEndDate] = useState(todayPlus(2))
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const selectedRegion = REGIONS.find((r) => r.id === selected)
  const cities = cityOptions[selected] ?? []
  const chosenCity = city === CUSTOM_CITY ? customCity.trim() : city

  useEffect(() => {
    let cancelled = false
    getRegionCatalog()
      .then((regions) => {
        if (!cancelled) setCityOptions(Object.fromEntries(regions.map((r) => [r.regionId, r.cities])))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  // 시작일을 고르면 종료일이 시작일보다 빠를 때 시작일로 맞춘다
  function handleStartDateChange(value) {
    setStartDate(value)
    if (value && endDate < value) setEndDate(value)
  }

  // 지도(memo)에 넘기는 함수라 매 렌더마다 새로 만들면 제목을 칠 때마다 지도가 다시 그려진다
  const selectRegion = useCallback((id) => {
    setSelected(id)
    setCity('')
    setCustomCity('')
  }, [])

  async function handleSubmit() {
    if (!title.trim()) {
      setError('여행 제목을 입력해주세요.')
      return
    }
    if (city === CUSTOM_CITY && !/^[가-힣]{1,15}$/.test(chosenCity)) {
      setError('세부 지역은 한글 시·군 이름으로 입력해주세요. (예: 성남, 곡성군)')
      return
    }
    if (endDate < startDate) {
      setError('종료일은 시작일보다 빠를 수 없습니다.')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const trip = await createTrip({ title, region: selectedRegion.name, city: chosenCity, startDate, endDate })
      // 생성 직후에는 기존 일정 화면이 아닌 전용 '일정 만들기' 화면에서 일차별 계획을 입력한다
      // replace: 뒤로가기로 이미 만든 여행의 '새 여행 생성' 폼에 다시 돌아오지 않도록 폼 기록을 대체한다
      navigate(`/trips/${trip.tripId}/plan`, { replace: true })
    } catch (err) {
      setError(err.message ?? '여행 생성에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="newtrip">
      <div className="page-head newtrip__head">
        <div>
          <h1 className="page-title">새 여행 생성하기</h1>
          <p className="page-subtitle">국내 여행지를 선택해주세요</p>
        </div>
        <BackButton fallback="/" />
      </div>

      <div className="newtrip__body">
        <div className="card newtrip__map-card">
          <p className="newtrip__map-label">대한민국 지도</p>
          <KoreaMap selected={selected} onSelect={selectRegion} />
        </div>

        <div className="newtrip__list">
          {REGIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`newtrip__option ${selected === r.id ? 'newtrip__option--selected' : ''}`}
              onClick={() => selectRegion(r.id)}
            >
              <div>
                <p className="newtrip__option-name">{r.name}</p>
                <p className="newtrip__option-desc">{r.desc}</p>
              </div>
              {selected === r.id && <span className="newtrip__check">✓</span>}
            </button>
          ))}
        </div>
      </div>

      {cities.length > 0 && (
        <div className="card newtrip__city">
          <div className="newtrip__field">
            <label htmlFor="trip-city">
              세부 지역 (시) <span className="newtrip__optional">선택</span>
            </label>
            <select id="trip-city" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">{selectedRegion.name} 전체</option>
              {cities.length > 1 &&
                cities.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              <option value={CUSTOM_CITY}>직접 입력 (다른 시·군)</option>
            </select>
          </div>
          {city === CUSTOM_CITY && (
            <div className="newtrip__field">
              <label htmlFor="trip-custom-city">시·군 이름</label>
              <input
                id="trip-custom-city"
                type="text"
                maxLength={15}
                placeholder="예: 성남, 곡성, 양평"
                value={customCity}
                onChange={(e) => setCustomCity(e.target.value)}
              />
            </div>
          )}
          <p className="newtrip__city-hint">
            도시를 고르면 여행 목록에 그 지역 사진을, 실시간 알림에 그 도시 기준 날씨를 보여드려요. 직접 입력한 시·군은 사진만 그 지역으로
            나오고 날씨는 {selectedRegion.name} 대표 도시 기준이에요. 고르지 않으면 {selectedRegion.name} 전체를 보여드려요.
          </p>
        </div>
      )}

      <div className="card newtrip__details">
        <div className="newtrip__field">
          <label htmlFor="trip-title">여행 제목</label>
          <input
            id="trip-title"
            type="text"
            placeholder="예: 경주 힐링 여행"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="newtrip__field">
          <label htmlFor="trip-start">시작일</label>
          <input
            id="trip-start"
            type="date"
            value={startDate}
            onChange={(e) => handleStartDateChange(e.target.value)}
          />
        </div>

        <div className="newtrip__field">
          <label htmlFor="trip-end">종료일</label>
          <input
            id="trip-end"
            type="date"
            min={startDate}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      {error && <p className="newtrip__error">{error}</p>}

      <div className="newtrip__footer">
        <button type="button" className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>
          <Busy busy={submitting} text="생성 중...">
            {`${selectedRegion?.name}${chosenCity ? ` · ${chosenCity}` : ''} 선택 · 다음 단계로 진행 →`}
          </Busy>
        </button>
      </div>
    </div>
  )
}
