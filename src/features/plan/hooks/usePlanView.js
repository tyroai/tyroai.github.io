import { useCallback, useState } from "react"

// Kişisel veri değil (yalnız görünüm seçimi): çıkışta silinmesi gerekmez.
const KEY = "tyro-plan-view-v1"
const VIEWS = new Set(["list", "grid"])

function read() {
  try {
    const v = window.localStorage.getItem(KEY)
    return VIEWS.has(v) ? v : "list"
  } catch {
    return "list"
  }
}

/**
 * Planlama'nın görünümü (Liste · Takvim): en son bırakılan hatırlanır (ürün sahibi), sayfa her
 * açılışta oradan başlar. Depo kapalıysa Liste.
 */
export function usePlanView() {
  const [view, setView] = useState(read)
  const change = useCallback((next) => {
    if (!VIEWS.has(next)) return
    setView(next)
    try {
      window.localStorage.setItem(KEY, next)
    } catch {
      // Depo kapalı: seçim yalnız bu açılışta.
    }
  }, [])
  return [view, change]
}
