import { useCallback, useMemo, useRef, useState } from "react"
import { CardRefreshContext, useCardRefresh } from "./cardRefresh"

/** Kartın Yenile kapsamı (`cardRefresh.js`): kart kabuğu kurar, menü ve widget içinden okunur. */
export function CardRefreshScope({ children }) {
  const fn = useRef(null)
  const lastAt = useRef(0)
  const [entry, setEntry] = useState(null) // { cooldownMs } — kayıt varsa

  const register = useCallback((run, cooldownMs) => {
    const own = { run }
    fn.current = own
    setEntry({ cooldownMs })
    return () => {
      if (fn.current !== own) return
      fn.current = null
      setEntry(null)
    }
  }, [])

  const run = useCallback(() => {
    const cooldown = entry?.cooldownMs ?? 0
    if (!fn.current || Date.now() - lastAt.current < cooldown) return
    lastAt.current = Date.now()
    try {
      const out = fn.current.run()
      if (out && typeof out.catch === "function") out.catch(() => {})
    } catch {
      // Kartın kendi hata durumu ekranda; menü sessiz.
    }
  }, [entry])

  // Menü açılınca okunur: bekleme sürüyorsa satır pasif görünür.
  const cooling = useCallback(() => Date.now() - lastAt.current < (entry?.cooldownMs ?? 0), [entry])

  const value = useMemo(
    () => ({ register, run, cooling, ready: Boolean(entry) }),
    [register, run, cooling, entry],
  )
  return <CardRefreshContext.Provider value={value}>{children}</CardRefreshContext.Provider>
}

/**
 * Verisini sayfadan alan kart için (`renderWidget`: takvim, odak, hava): kartı çizen yer kaydı
 * kartın yanına koyar, widget dosyasına dokunulmaz.
 */
export function RefreshOn({ run, cooldownMs = 0 }) {
  useCardRefresh(run, { cooldownMs })
  return null
}
