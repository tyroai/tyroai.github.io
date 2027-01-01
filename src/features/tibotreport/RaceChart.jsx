import { useMemo, useState } from "react"
import { useReport } from "./ReportContext"
import { runningOf } from "./lib/signals"

const path = (values, last, top) =>
  values
    .map(
      (v, i) =>
        `${((i / Math.max(1, last)) * 100).toFixed(2)},${(100 - (v / top) * 100).toFixed(2)}`,
    )
    .join(" ")

/** Biriken talep: bu dönem düz çizgi, karşılaştırma kesik. Üstünde gezinince o günün iki toplamı. */
export function RaceChart({ model }) {
  const { t, doc, words } = useReport()
  const { range, comparison, rows, previous } = model
  const [now, before] = useMemo(
    () => [runningOf(doc, rows, range), runningOf(doc, previous, comparison)],
    [doc, rows, range, previous, comparison],
  )
  const last = Math.max(now.length, before.length) - 1
  const top = Math.max(now.at(-1), before.at(-1), 1)
  const [at, setAt] = useState(null)
  const day = at ?? last
  const value = (list) => words.num(list[Math.min(day, list.length - 1)])
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width
    setAt(Math.round(Math.min(1, Math.max(0, x)) * last))
  }
  return (
    <figure className="trp-race">
      <figcaption>
        <span data-line="now">
          {t("tibotReport.race.now")} <b>{value(now)}</b>
        </span>
        <span data-line="before">
          {t(`tibotReport.race.${comparison.kind}`)} <b>{value(before)}</b>
        </span>
        <span>
          {at === null
            ? t("tibotReport.race.total")
            : t("tibotReport.race.day", { n: words.num(at + 1) })}
        </span>
      </figcaption>
      <div
        className="trp-race-plot"
        role="img"
        aria-label={t("tibotReport.race.label", {
          a: words.num(now.at(-1)),
          b: words.num(before.at(-1)),
        })}
        onPointerMove={move}
        onPointerLeave={() => setAt(null)}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline data-line="before" points={path(before, last, top)} />
          <polyline data-line="now" points={path(now, last, top)} />
        </svg>
        {at !== null && (
          <i
            style={{ insetInlineStart: `${(at / Math.max(1, last)) * 100}%` }}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="trp-race-axis" aria-hidden="true">
        <span>{words.day(doc.base, range.from)}</span>
        <span>{words.day(doc.base, range.to)}</span>
      </div>
    </figure>
  )
}
