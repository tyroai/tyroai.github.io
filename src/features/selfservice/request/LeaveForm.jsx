import { useMemo, useState } from "react"
import { useToday } from "@/hooks/useToday"
import { formFields } from "@/lib/requestForm"
import { cn } from "@/lib/utils"
import { ImpactCard } from "./leave/ImpactCard"
import { LeaveFields } from "./leave/LeaveFields"
import { RangeCalendar } from "./leave/RangeCalendar"
import { useLeaveImpact } from "./leave/useLeaveImpact"

/**
 * İzin talebi: solda tür, iki uç (hangisini seçtiğini gösterir) ve satır içi aralık takvimi;
 * sağda canlı etki kartı (iş günü, bakiye, köprü, çakışma, ekip, toplantı). Form ≥ 44rem'de iki
 * sütun (kabın sorgusu; dikey tablette takvim tek ay), dar ekranda alt alta; sol sütun genişse
 * dört alan tek satırda. Alanlar şablondaki: tür · süre (tam gün · öğleden önce · öğleden sonra —
 * ERP'nin yarım gün alanları) · başlangıç · bitiş. Yarım gün seçilince aralık başlangıç gününe
 * iner; aralık uzayınca yarım gün silinir: çok günlük izinde ERP'de yarım gün yok.
 * `leaves`: kişinin izin kayıtları (çakışma, bekleyen, takvim katmanı); `teamEnabled`: Ekibim'i
 * görebilen kişi — yalnız ona "ekibinden kimler izinde" satırı ve takvimde ekip işareti.
 * `step` (telefonun adım akışı): yok → iki bölüm birlikte; "dates" → yalnız tür, uçlar ve
 * takvim; "summary" → yalnız etki kartı, tam genişlik. Durum (etkin uç, köprü geri alma) adımlar
 * arasında korunur: bileşen aynı kalır, yalnız bölüm çizilmez.
 */
const oneDay = (a, b) =>
  a instanceof Date && b instanceof Date && a.toDateString() === b.toDateString()

export function LeaveForm({ form, idBase, balance, leaves, teamEnabled, step = null }) {
  const today = useToday()
  const fields = useMemo(
    () => Object.fromEntries(formFields("leaveRequest").main.map((f) => [f.name, f])),
    [],
  )
  const { values, errors } = form
  const [active, setActive] = useState("start")
  // Köprü günü eklenince önceki aralık saklanır: "Geri al" ona döner.
  const [undo, setUndo] = useState(null)
  const impact = useLeaveImpact({ values, leaves, balance, teamEnabled, today })

  const range = (start, end) => {
    form.setRange(start, end)
    // Takvim iki ucu işlevsel güncellemeyle yazar: silme de öyle olmalı, yoksa aralığı ezer.
    if (values.half && !oneDay(start, end)) form.patch({ half: undefined })
  }
  const pickRange = (next) => {
    setUndo(null)
    // Yarım günde takvim tek gün seçer: dokunulan gün hem başlangıç hem bitiş, bitiş kilitli.
    if (values.half) {
      const day = oneDay(next.start, values.start) && next.end ? next.end : next.start
      form.setRange(day, day)
      setActive("start")
      return
    }
    range(next.start, next.end)
    setActive(next.active)
  }
  const setRange = (start, end, bridge = false) => {
    setUndo(bridge ? { start: values.start, end: values.end } : null)
    range(start, end)
    setActive("start")
  }
  const pickHalf = (half) => {
    setUndo(null)
    const start = values.start ?? null
    form.patch(half && start && !oneDay(start, values.end) ? { half, end: start } : { half })
    if (half) setActive("start")
  }
  const undoBridge = () => {
    if (undo) range(undo.start, undo.end)
    setUndo(null)
  }

  const dates = step !== "summary"
  const summary = step !== "dates"
  const both = dates && summary
  return (
    <div
      className={cn(
        "grid gap-6",
        both && "@[44rem]/form:grid-cols-[minmax(0,1fr)_21rem] @[44rem]/form:items-start",
      )}
    >
      {dates && (
        <div className="@container/fields min-w-0 space-y-5 shorter:space-y-4">
          <LeaveFields
            idBase={idBase}
            fields={fields}
            values={values}
            errors={errors}
            onKind={(v) => form.setSlot("kind", v)}
            onHalf={pickHalf}
            active={active}
            onActive={setActive}
          />
          {/* Takvim kendi yüzeyinde: girişlerle karışmasın, göz alanları ve takvimi ayrı görsün. */}
          <div
            data-tour="req-calendar"
            className="rounded-[1.125rem] border border-black/[0.06] bg-foreground/[0.02] p-3 dark:border-white/[0.08] dark:bg-white/[0.025] pointer-coarse:px-1.5 pointer-coarse:pb-2 pointer-coarse:pt-1 @[36rem]/fields:p-4"
          >
            <RangeCalendar
              start={values.start ?? null}
              end={values.end ?? null}
              active={active}
              own={impact.own}
              team={impact.teamDays}
              today={today}
              onChange={pickRange}
            />
          </div>
        </div>
      )}
      {summary && (
        <div
          data-tour="req-impact"
          className={cn("min-w-0", both && "@[44rem]/form:sticky @[44rem]/form:top-0")}
        >
          <ImpactCard
            impact={impact}
            values={values}
            onRange={setRange}
            undo={undo}
            onUndo={undoBridge}
          />
        </div>
      )}
    </div>
  )
}
