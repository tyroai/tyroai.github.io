import { createContext, useContext, useEffect, useRef } from "react"

/**
 * Kartın ••• menüsündeki Yenile — YALNIZ o widget'ın verisi, bellek atlanarak. Kart kabuğu
 * (`EditableCard`, header penceresi) kapsamı kurar; widget kendi kaynağını `useCardRefresh(fn)` ile
 * kaydeder, menü yalnız kayıt varsa satırı gösterir (verisi olmayan kartta satır yok). Öteki kartların
 * belleğine dokunulmaz: başka kaynağa istek gitmez.
 *
 * `cooldownMs`: yönetilen fonksiyona (ERP görevlisi, İETT) ya da Ticket akışına giden kartta art arda
 * basış o süre içinde yok sayılır — her basış bir fonksiyon çağrısı ya da akış çalıştırması.
 */
export const CardRefreshContext = createContext(null)

/** Görevliye ya da akışa giden kartların bekleme süresi. */
export const PAID_COOLDOWN_MS = 15_000

/** Widget tarafı: kartın Yenile'si bu işlevi çağırır (son hâli; her çizimde yeni olabilir). */
export function useCardRefresh(fn, { cooldownMs = 0 } = {}) {
  const scope = useContext(CardRefreshContext)
  const ref = useRef(fn)
  useEffect(() => {
    ref.current = fn
  })
  const register = scope?.register
  const has = typeof fn === "function"
  useEffect(() => {
    if (!register || !has) return undefined
    return register(() => ref.current?.(), cooldownMs)
  }, [register, cooldownMs, has])
}

/** Menü tarafı (`CardHandle`): `{ ready, run, cooling }` ya da kapsam dışıysa `null`. */
export function useCardRefreshMenu() {
  return useContext(CardRefreshContext)
}
