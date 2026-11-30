import useDelayedFlag from '../lib/useDelayedFlag.js'
import './Loading.css'

// 로딩 표시는 모두 여기 것을 쓴다 (빙글 도는 원, 0.3초 넘게 걸릴 때만 보인다)

// 화면·목록을 불러오는 중. compact: 카드 안의 한 줄 안내처럼 좁은 곳 (<p> 안에 넣을 수 있게 span 으로 그린다)
// overlay: 지도처럼 이미 자리를 차지한 영역 위에 덮는다
export default function Loading({ text = '불러오는 중...', compact = false, overlay = false }) {
  const show = useDelayedFlag(true)
  const Tag = compact ? 'span' : 'div'

  return (
    <Tag
      className={`loading${compact ? ' loading--compact' : ''}${overlay ? ' loading--overlay' : ''}`}
      role="status"
      // 보이기 전에도 자리는 잡아 두어 화면이 밀리지 않게 한다
      style={show ? undefined : { visibility: 'hidden' }}
    >
      <span className="spinner spinner--large" aria-hidden="true" />
      <span>{text}</span>
    </Tag>
  )
}

// 버튼처럼 처리 중에 내용이 바뀌는 곳. 오래 걸리면 원과 text 를 보여주고, 아니면 children 을 그대로 둔다.
// text="" 이면 원만 보여준다 (자리가 좁은 버튼)
export function Busy({ busy, text, children = null }) {
  const show = useDelayedFlag(busy)
  if (!show) return children
  const label = text ?? children

  return (
    <>
      <span className={`spinner${label ? ' spinner--before-text' : ''}`} role="img" aria-label="처리 중" />
      {label}
    </>
  )
}
