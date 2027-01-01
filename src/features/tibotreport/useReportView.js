import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { afterBackSettles } from "@/hooks/useBackToClose"
import { onSessionClear } from "@/lib/sessionCache"
import { isNarrowed, PRIVATE, queryOf, readView, writeView } from "./lib/link"
import { openingPreset, presetOf, presetPeriod } from "./lib/period"
import { attachReader } from "./lib/views"
import { TAB_NAMES, tabOf } from "./sections"

// Başka sayfaya gidip dönünce rapor kaldığı görünümle açılır (yalnız bu oturumda).
let left = ""
onSessionClear(function tibotReportView() {
  left = ""
})
const NOBODY = { person: [], agent: [] }

/**
 * Raporun görünümü: sekme, dönem, karşılaştırma ve filtre adreste durur (`lib/link.ts`). Her seçim bir
 * geçmiş adımıdır, Geri onu geri alır. Kişi seçimi adrese yazılmaz, burada bellekte kalır.
 */
export function useReportView(doc) {
  const [params, setParams] = useSearchParams()
  const [people, setPeople] = useState(NOBODY)
  const tab = tabOf(params)
  const view = useMemo(() => readView(doc, params), [doc, params])
  const filters = useMemo(() => {
    const out = { ...view.filters }
    for (const key of PRIVATE)
      out[key] = people[key].map((n) => doc.names[key].indexOf(n)).filter((id) => id >= 0)
    return out
  }, [doc, view, people])
  const opening = useMemo(() => openingPreset(doc.base, doc.today, doc.cols.day), [doc])
  const choice = view.choice ?? opening
  const period = useMemo(
    () => (typeof choice === "string" ? presetPeriod(doc.base, doc.today, choice) : choice),
    [choice, doc],
  )

  const latest = useRef(params)
  const arrived = useRef(false)
  useEffect(() => {
    latest.current = params
    // Çıplak adresle gelen kaldığı yerden sürer; bağlantıyla gelen kendi görünümünü açar.
    const resume = !arrived.current && left && !params.has("tab") && !isNarrowed(params)
    arrived.current = true
    if (resume) setParams(left, { replace: true })
    else left = params.toString()
  }, [params, setParams])

  /** Değişen parçaları yazar; açık çekmecenin geçmiş adımı kapanınca. */
  const show = useCallback(
    (patch, nextTab) => {
      afterBackSettles(() => {
        if (patch.filters) {
          const names = (key) => patch.filters[key].map((id) => doc.names[key][id])
          setPeople({ person: names("person"), agent: names("agent") })
        }
        const now = latest.current
        const next = writeView(doc, now, { ...readView(doc, now), ...patch })
        if (nextTab === TAB_NAMES[0]) next.delete("tab")
        else if (nextTab) next.set("tab", nextTab)
        if (next.toString() !== now.toString()) setParams(next)
      })
    },
    [doc, setParams],
  )
  const onPeriod = useCallback(
    (p) => show({ choice: presetOf(doc.base, doc.today, p) ?? p }),
    [doc, show],
  )
  // Kayıtlı görünümler (`lib/views.ts`): kenar menüsü ve araç çubuğu bu görünümü okur ve değiştirir.
  const query = useMemo(() => queryOf(doc, view, opening), [doc, view, opening])
  const named = PRIVATE.some((key) => filters[key].length > 0)
  useEffect(
    () =>
      attachReader({
        query: named ? null : query,
        open: (text) => show(readView(doc, new URLSearchParams(text))),
      }),
    [doc, query, named, show],
  )
  return { tab, filters, period, prefer: view.prefer, query, show, onPeriod }
}
