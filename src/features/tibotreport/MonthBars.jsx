import { useLayoutEffect, useRef } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useScrollFade } from "@/hooks/useScrollFade"
import { monthDate } from "./lib/period"
import { useReport } from "./ReportContext"

/**
 * Ay ay çubuklar: seçili dönem palet renginde, dönem dışındaki en yüksek ay turuncu, gerisi sakin. `onPick` verilirse her ay düğmedir
 * (o aya geçer); verilmezse yalnız okunur. `label(value)`: çubuğun değeri, balonda ve ekran okuyucuda.
 */
export function MonthBars({ values, months, label, onPick, title }) {
  const { t, doc, words } = useReport()
  // Dokunmatikte çubuk parmak genişliğinde, sığmayan aylar kayarak gelir: son aylar açık başlar.
  const track = useRef(null)
  const count = values.length
  useScrollFade(track, "x", 24)
  useLayoutEffect(() => {
    track.current.scrollLeft = track.current.scrollWidth
  }, [count])
  const top = Math.max(...values.map((v) => v ?? 0), 0) || 1
  const peak = values.lastIndexOf(Math.max(...values.map((v) => v ?? 0)))
  const Bar = onPick ? "button" : "div"
  return (
    <div
      ref={track}
      className="trp-bars"
      data-pick={onPick ? "" : undefined}
      role="group"
      aria-label={title}
    >
      {values.map((v, m) => {
        const date = monthDate(doc.base, m)
        const on = m >= months.from && m <= months.to
        const highest = m === peak && (v ?? 0) > 0
        const text = `${words.monthName(doc.base, m, "long")}: ${label(v)}${highest ? ` · ${t("tibotReport.peak")}` : ""}`
        // Yazı yalnız uçlarda: dönemin sonu ve en yüksek ay (yan yanaysalar çakışmasın, yalnız son).
        const said =
          v != null &&
          !(on && months.part) &&
          (m === months.to || (m === peak && Math.abs(peak - months.to) > 1))
        return (
          <Tooltip key={m}>
            <TooltipTrigger asChild>
              <Bar
                {...(onPick
                  ? { type: "button", onClick: () => onPick(m), "aria-pressed": on }
                  : { tabIndex: 0, role: "img", "aria-label": text })}
                className="trp-bar"
                data-on={on || undefined}
                data-peak={(highest && !on) || undefined}
                data-part={(on && months.part) || undefined}
                data-press="none"
              >
                {onPick && <span className="sr-only">{text}</span>}
                <span className="trp-bar-track" aria-hidden="true">
                  <span className="trp-bar-fill" style={{ height: `${((v ?? 0) / top) * 100}%` }}>
                    {said && <span className="trp-bar-value">{label(v)}</span>}
                  </span>
                </span>
                <span className="trp-bar-month" aria-hidden="true">
                  {words.monthName(doc.base, m)}
                  {(m === 0 || date.getUTCMonth() === 0) && <i>{words.year(date)}</i>}
                </span>
              </Bar>
            </TooltipTrigger>
            <TooltipContent>{text}</TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}
