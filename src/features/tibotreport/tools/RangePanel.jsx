import { useEffect, useMemo, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { useLocale } from "@/hooks/useLocale"
import { isRtl } from "@/lib/rovingKeys"
import { firstDayOfWeek } from "@/lib/weekStart"
import { useReport } from "../ReportContext"
import { dateOf, monthOf, monthWeeks } from "../lib/period"

const STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

/**
 * Tarih aralığı: ilk basış başlangıç, ikinci basış bitiş (daha erken bir gün yeni başlangıç olur).
 * Verinin olmadığı günler kapalı. Klavye: oklar gün ve hafta, Enter seçer.
 * `spanFrom(gün)` verilirse uzunluk bellidir: tek basış bütün aralığı seçer. `last`: basılabilen son gün.
 */
export function RangePanel({ range, onApply, spanFrom, last: limit, hint }) {
  const { t, doc, words } = useReport()
  const { locale } = useLocale()
  const { base, today } = doc
  const [pick, setPick] = useState(range)
  const final = limit ?? today
  const opening = spanFrom ? Math.min(range.from, final) : range.to
  const [month, setMonth] = useState(() => monthOf(base, opening))
  const [focus, setFocus] = useState(opening)
  const moved = useRef(false)
  const grid = useRef(null)
  const firstDay = firstDayOfWeek(locale)
  const weeks = useMemo(() => monthWeeks(base, month, firstDay), [base, month, firstDay])
  const names = useMemo(() => {
    const format = (weekday) => new Intl.DateTimeFormat(locale, { weekday, timeZone: "UTC" })
    // Pazar gününden başlayan sabit bir hafta.
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.UTC(2023, 0, 1 + ((firstDay + i) % 7)))
      return { short: format("short").format(d), long: format("long").format(d) }
    })
  }, [locale, firstDay])
  const last = monthOf(base, final)
  const days = weeks.flat().filter((d) => d !== null)
  // Tek sekme durağı: odaktaki gün bu ayda değilse ayın ilk günü.
  const stop = days.includes(focus) ? focus : days[0]

  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    grid.current?.querySelector("[tabindex='0']")?.focus()
  }, [focus])

  const choose = (day) => {
    setFocus(day)
    if (spanFrom) return setPick(spanFrom(day))
    setPick((p) =>
      p.to !== null || day < p.from ? { from: day, to: null } : { from: p.from, to: day },
    )
  }
  const onKeyDown = (e) => {
    const step = STEPS[e.key]
    if (!step) return
    e.preventDefault()
    const flip = Math.abs(step) === 1 && isRtl(e.currentTarget) ? -1 : 1
    const next = Math.min(final, Math.max(0, stop + step * flip))
    moved.current = true
    setFocus(next)
    setMonth(monthOf(base, next))
  }
  const end = pick.to ?? pick.from
  return (
    <div className="trp-range">
      <div className="trp-range-head">
        <ActionButton
          tone="plain"
          iconOnly
          disabled={month === 0}
          aria-label={t("tibotReport.range.back")}
          onClick={() => setMonth(month - 1)}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} aria-hidden="true" />
        </ActionButton>
        <b aria-live="polite">{words.monthName(base, month, "long")}</b>
        <ActionButton
          tone="plain"
          iconOnly
          disabled={month === last}
          aria-label={t("tibotReport.range.next")}
          onClick={() => setMonth(month + 1)}
        >
          <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} aria-hidden="true" />
        </ActionButton>
      </div>
      <table ref={grid} onKeyDown={onKeyDown}>
        <thead>
          <tr>
            {names.map((n) => (
              <th key={n.long} scope="col" abbr={n.long}>
                {n.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, w) => (
            <tr key={w}>
              {week.map((day, d) => (
                <td
                  key={d}
                  data-in={(day !== null && day >= pick.from && day <= end) || undefined}
                  data-start={day === pick.from || undefined}
                  data-end={day === end || undefined}
                >
                  {day !== null && (
                    <button
                      type="button"
                      disabled={day > final}
                      tabIndex={day === stop ? 0 : -1}
                      aria-pressed={day === pick.from || day === end}
                      onClick={() => choose(day)}
                    >
                      <span aria-hidden="true">{dateOf(base, day).getUTCDate()}</span>
                      <span className="sr-only">{words.day(base, day)}</span>
                    </button>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {hint && <p className="trp-range-hint">{hint}</p>}
      <div className="trp-range-foot">
        <span aria-live="polite">
          {pick.to === null
            ? t("tibotReport.range.end")
            : words.periodName(base, { from: pick.from, to: pick.to })}
        </span>
        <ActionButton tone="prominent" onClick={() => onApply({ from: pick.from, to: end })}>
          {t("tibotReport.range.apply")}
        </ActionButton>
      </div>
    </div>
  )
}
