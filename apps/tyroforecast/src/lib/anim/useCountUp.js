// ════════════════════════════════════════════════════════════════════════════
// useCountUp — sayı geçiş hook'u
// ────────────────────────────────────────────────────────────────────────────
// İlk çizimde değer DOĞRUDAN gösterilir (Emil: kullanıcının okuduğu sayıyı her
// açılışta sıfırdan saydırmak dekorasyon — Ana Sayfa günde onlarca kez
// açılıyor). Yalnızca değer gerçekten DEĞİŞİNCE eski değerden yenisine 400ms
// ease-out geçer (yeni tahmin geldiğinde farkı fark ettirir).
// "Hareketi azalt" açıksa geçiş yok, değer anında yazılır.
// ════════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState } from 'react'

// ease-out cubic: hızlı başlar, yumuşak biter
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3)
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * @param {number} target — gösterilecek sayı
 * @param {object} opts
 *   - duration: ms (default 400)
 * @returns {number} gösterilecek (ara) değer
 */
export function useCountUp(target, opts = {}) {
  const { duration = 400 } = opts
  const safeTarget = Number.isFinite(Number(target)) ? Number(target) : 0
  const [value, setValue] = useState(safeTarget)
  const shownRef = useRef(safeTarget)
  const rafRef = useRef(null)

  useEffect(() => {
    const from = shownRef.current
    if (from === safeTarget) return
    if (reducedMotion()) {
      shownRef.current = safeTarget
      setValue(safeTarget)
      return
    }
    let startTs = null
    const tick = (ts) => {
      if (startTs == null) startTs = ts
      const progress = Math.min(1, (ts - startTs) / duration)
      const next = progress < 1 ? from + (safeTarget - from) * easeOutCubic(progress) : safeTarget
      shownRef.current = next
      setValue(next)
      if (progress < 1) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [safeTarget, duration])

  return value
}
