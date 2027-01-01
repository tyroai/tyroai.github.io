import { useLayoutEffect, useRef } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useScrollFade } from "@/hooks/useScrollFade"
import { useReport } from "./ReportContext"

/** Son on iki hafta (basınca o haftaya geçer) ve beklenen dört hafta (soluk, yalnız okunur). */
export function WeekBars({ weeks, onPick }) {
  const { t, doc, words } = useReport()
  // Dokunmatikte çubuk parmak genişliğinde, şerit kayar: son haftalar açık başlar.
  const track = useRef(null)
  useScrollFade(track, "x", 24)
  useLayoutEffect(() => {
    track.current.scrollLeft = track.current.scrollWidth
  }, [])
  const bars = [
    ...weeks.past.map((w) => ({ ...w, ahead: false })),
    ...weeks.next.map((w) => ({ ...w, ahead: true })),
  ]
  const top = Math.max(...bars.map((w) => w.count), 1)
  const firstAhead = weeks.past.length
  return (
    <div
      ref={track}
      className="trp-bars trp-weeks"
      data-pick=""
      role="group"
      aria-label={t("tibotReport.weeks.title")}
    >
      {bars.map((w, i) => {
        const count = words.num(w.count)
        const text = t(w.ahead ? "tibotReport.weeks.ahead" : "tibotReport.weeks.past", {
          d: words.shortDay(doc.base, w.from),
          n: count,
          s: words.num(weeks.spread),
        })
        const Bar = w.ahead ? "div" : "button"
        const said = i === firstAhead - 1 || i === firstAhead
        return (
          <Tooltip key={w.from}>
            <TooltipTrigger asChild>
              <Bar
                {...(w.ahead
                  ? { role: "img", tabIndex: 0, "aria-label": text }
                  : { type: "button", onClick: () => onPick(w.from), "data-press": "none" })}
                className="trp-bar"
                data-on={!w.ahead || undefined}
                data-peak={w.high || undefined}
                data-ahead={w.ahead || undefined}
              >
                {!w.ahead && <span className="sr-only">{text}</span>}
                <span className="trp-bar-track" aria-hidden="true">
                  <span className="trp-bar-fill" style={{ height: `${(w.count / top) * 100}%` }}>
                    {said && <span className="trp-bar-value">{count}</span>}
                  </span>
                </span>
                <span className="trp-bar-month" aria-hidden="true">
                  {i % 2 === (bars.length - 1) % 2 ? words.shortDay(doc.base, w.from) : ""}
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
