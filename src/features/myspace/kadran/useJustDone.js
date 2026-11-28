import { useCallback, useEffect, useRef, useState } from "react"

// "Tamamlandı" işareti çizilip okunur (DoneMark ~400 ms), sonra satır uçar (`kd-row-fly` 320 ms).
const HOLD_MS = 1300
const FLY_MS = 340

/**
 * Az önce tamamlanan görev: `{ id, out }` — `out` uçarken. Özet'in "Sıradaki" listesi biten görevi
 * hemen düşürürdü (yeşil işaret görünmeden "uçtu"); bu süre boyunca satır yerinde kalır.
 */
export function useJustDone() {
  const [state, setState] = useState(null)
  const timers = useRef([])
  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  useEffect(() => clear, [])
  const fly = useCallback((id) => {
    clear()
    setState({ id, out: false })
    timers.current = [
      setTimeout(() => setState({ id, out: true }), HOLD_MS),
      setTimeout(() => setState(null), HOLD_MS + FLY_MS),
    ]
  }, [])
  return [state, fly]
}
