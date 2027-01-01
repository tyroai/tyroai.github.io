import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { markRequestFound } from "@/lib/requestStatus"
import { arrivals, watchDelay } from "@/features/selfservice/lib/selfServiceWatch"
import { recordKey } from "@/lib/selfServiceModel"

const NO_KEYS = new Set()
const hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden"

/**
 * YENİ KAYIT GÖZCÜSÜ. Yeni talep düğmesi talebi sohbette başlatınca (`start(kind)`), sayfa açık
 * ve sekme görünürken ERP verisi artan aralıklarla yeniden okunur (`WATCH_AT_MS`). Sekme
 * gizliyken sayaç durur (kalan süre saklanır), sayfadan çıkınca biter: durum bu bileşende.
 *
 * - `newKeys`: İLK düğmedeki yüklemede olmayan kayıtlar — "Yeni" rozeti, sayfada kaldıkça durur.
 * - `arrived`: SON düğmeden sonra gelen, o düğmenin türünden kayıt; gelince yoklama biter.
 * - `stop()`: satırı kapatır ve yoklamayı bitirir; rozetler kalır.
 * - Gelen kayıt sonradan listeden düşerse (taslak silindi) satır kapanır: "bekleniyor"a dönüp
 *   yoklamayı yeniden başlatmaz.
 * - `holding`: talep formu açık. Karşılaştırma formun açıldığı anki veriyle yapılır: v2 taslağı
 *   form kapanmadan listeye düşer, kapanış anındaki veri onu "eski" sayardı (rozet çıkmazdı).
 *
 * Önbellek ve çıkış kuralı `useSelfService`te; burada yalnız `refresh()` çağrılır.
 */
export function useNewRecordWatch({ data, refresh, holding = false }) {
  // { id, kind, first, last, step, off } — first: ilk düğmedeki veri, last: son düğmedeki.
  const [watch, setWatch] = useState(null)
  const refreshRef = useRef(refresh)
  useEffect(() => {
    refreshRef.current = refresh
  })

  const base = useRef(null)
  useEffect(() => {
    if (!holding) base.current = null
    else if (!base.current) base.current = data
  }, [holding, data])

  const start = useCallback(
    (kind) => {
      const from = base.current ?? data
      // Veri hazır değilse karşılaştırılacak bir başlangıç yok: yoklama anlamsız.
      if (!from) return
      setWatch((w) => ({
        id: (w?.id ?? 0) + 1,
        kind,
        first: w?.first ?? from,
        last: from,
        step: 0,
        off: false,
      }))
    },
    [data],
  )
  const stop = useCallback(() => setWatch((w) => (w ? { ...w, off: true } : w)), [])

  const newKeys = useMemo(
    () => (watch && data ? arrivals(watch.first, data, watch.kind).keys : NO_KEYS),
    [watch, data],
  )
  const arrived = useMemo(
    () => (watch && !watch.off && data ? arrivals(watch.last, data, watch.kind).first : null),
    [watch, data],
  )

  // Gelen kayıt hatırlanır (çizim sırasında, efektsiz); silinip listeden düşünce gözcü biter.
  const gotKey = arrived ? recordKey(arrived) : null
  if (gotKey && watch && !watch.off && watch.got !== gotKey) setWatch({ ...watch, got: gotKey })
  const vanished = Boolean(watch?.got && !gotKey)

  // Sohbetteki talep kartı "ERP'ye işlendi"ye geçer (`lib/requestStatus`).
  const kind = watch?.kind
  useEffect(() => {
    if (arrived) markRequestFound(kind, arrived)
  }, [arrived, kind])

  const id = watch?.id
  const step = watch?.step
  const live = Boolean(watch && !watch.off && !arrived && !vanished)
  useEffect(() => {
    const delay = live ? watchDelay(step) : null
    if (delay == null) return
    let left = delay
    let since = 0
    let timer = null
    const fire = () => {
      timer = null
      refreshRef.current?.()
      setWatch((w) => (w?.id === id ? { ...w, step: w.step + 1 } : w))
    }
    const resume = () => {
      if (timer || hidden()) return
      since = Date.now()
      timer = setTimeout(fire, left)
    }
    const pause = () => {
      if (!timer) return
      clearTimeout(timer)
      timer = null
      left = Math.max(0, left - (Date.now() - since))
    }
    const onVisibility = () => (hidden() ? pause() : resume())
    document.addEventListener("visibilitychange", onVisibility)
    resume()
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      if (timer) clearTimeout(timer)
    }
  }, [id, step, live])

  return { active: Boolean(watch && !watch.off && !vanished), arrived, newKeys, start, stop }
}
