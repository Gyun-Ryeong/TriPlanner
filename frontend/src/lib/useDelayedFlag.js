import { useEffect, useState } from 'react'

export const LOADING_DELAY_MS = 300

// active 가 delay 보다 오래 이어질 때만 true. 금방 끝나는 처리에서 로딩 표시가 깜빡이지 않게 한다
export default function useDelayedFlag(active, delay = LOADING_DELAY_MS) {
  const [late, setLate] = useState(false)

  useEffect(() => {
    if (!active) return undefined
    const timer = setTimeout(() => setLate(true), delay)
    return () => {
      clearTimeout(timer)
      setLate(false)
    }
  }, [active, delay])

  return active && late
}
