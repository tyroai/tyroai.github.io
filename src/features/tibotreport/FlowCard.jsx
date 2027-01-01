import { useLayoutEffect, useMemo, useRef } from "react"
import { Card } from "./Section"
import { useReport } from "./ReportContext"
import { flowByMonth, flowIn, flowPick } from "./lib/flow"
import { monthDate, monthStart, presetPeriod, rangeOf } from "./lib/period"

const SIDES = ["in", "out"]

/** Farkın yazısı: biriken artı, eriyen eksi. */
const signed = (words, n) => (n > 0 ? `+${words.num(n)}` : n < 0 ? `−${words.num(-n)}` : "0")

/**
 * Ay ay gelen ve kapanan. İkisi birbirine çok yakın, yan yana çubukta fark görünmez: çubuk yalnız
 * farkı çizer (yukarı birikti, aşağı eridi), altındaki iki sayıya basınca o talepler açılır.
 */
export function FlowCard({ rows }) {
  const { t, doc, words, open } = useReport()
  const { base, today } = doc
  const box = useRef(null)
  const months = useMemo(() => flowByMonth(doc, rows), [doc, rows])
  const year = useMemo(
    () => flowIn(doc, rows, rangeOf(base, today, presetPeriod(base, today, "m12"))),
    [doc, rows, base, today],
  )
  // Telefonda sığmaz: son aylar açık başlar.
  useLayoutEffect(() => {
    box.current.scrollLeft = box.current.scrollWidth
  }, [months.length])
  const nets = months.map((m) => m.in - m.out)
  const up = Math.max(...nets, 0)
  const down = Math.max(...nets.map((n) => -n), 0)
  const full = up + down || 1
  const grew = year.in - year.out
  const trend = grew > 0 ? "up" : grew < 0 ? "down" : "flat"
  return (
    <Card
      title={t("tibotReport.flow.title")}
      tip={t("tibotReport.flow.tip")}
      lead={t(`tibotReport.flow.${trend}`, {
        a: words.num(year.in),
        b: words.num(year.out),
        n: words.num(Math.abs(grew)),
      })}
    >
      <div
        ref={box}
        className="trp-matrix trp-flow"
        role="group"
        aria-label={t("tibotReport.flow.title")}
        tabIndex={0}
        style={{ "--trp-zero": `${(up / full) * 100}%` }}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">{t("tibotReport.name")}</span>
              </th>
              {months.map((_, m) => {
                const date = monthDate(base, m)
                return (
                  <th key={m} scope="col">
                    {words.monthName(base, m)}
                    {(m === 0 || date.getUTCMonth() === 0) && <i>{words.year(date)}</i>}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{t("tibotReport.flow.net")}</th>
              {nets.map((n, m) => (
                <td key={m} data-net={n > 0 ? "up" : n < 0 ? "down" : undefined}>
                  <span className="trp-net">
                    <i aria-hidden="true" style={{ height: `${(Math.abs(n) / full) * 100}%` }} />
                    <b>{signed(words, n)}</b>
                  </span>
                </td>
              ))}
            </tr>
            {SIDES.map((side) => (
              <tr key={side}>
                <th scope="row">{t(`tibotReport.flow.${side}`)}</th>
                {months.map((month, m) => (
                  <td key={m}>
                    <button
                      type="button"
                      disabled={!month[side]}
                      aria-label={`${words.monthName(base, m, "long")}, ${t(`tibotReport.flow.${side}`)}: ${words.num(month[side])}`}
                      onClick={() =>
                        open(
                          flowPick(t, side, {
                            from: monthStart(base, m),
                            to: Math.min(today, monthStart(base, m + 1) - 1),
                          }),
                        )
                      }
                    >
                      {words.num(month[side])}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
