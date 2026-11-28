import { useId } from "react"
import { useLocale } from "@/hooks/useLocale"
import { monthDaySpan, monthLabels } from "./format"
import { STAGES, countToday, hasWindow } from "./model"
import { MONTH_DAYS, MONTH_START, YEAR_DAYS, dayIndex, dayIndexOfDate, todayFraction, windowSegments } from "./windows"

// Çizim birimleri viewBox içindedir: grafik genişliğe göre ölçeklenir. Renk calendar.css'ten, yazı boyu t-* sınıflarından gelir.
const W = 960
const LABEL_W = 124
const PLOT_W = W - LABEL_W - 10
const HEAD_H = 36
const ROW_H = 26
const FOOT_H = 8
const BAR_H = 8
const BAR_R = 3
// Her eyalet satırında iki şerit: üstte ekim, altta hasat.
const LANE_Y = { planted: 4, harvested: 14 }

const x = (index) => LABEL_W + (PLOT_W * index) / YEAR_DAYS

/** Bir pencere: açık zemin (başlangıç–bitiş) ve üstünde koyu çekirdek (en yoğun aralık); yıl sonunu sarıyorsa iki parça. */
function Bars({ win, y }) {
  if (!hasWindow(win)) return null
  const draw = (from, to, part) =>
    windowSegments(dayIndex(from), dayIndex(to)).map(([a, b], i) => (
      <rect
        key={`${part}${i}`}
        className="cbot-cal-bar"
        data-part={part}
        x={x(a)}
        y={y}
        width={x(b + 1) - x(a)}
        height={BAR_H}
        rx={BAR_R}
      />
    ))
  return (
    <>
      {draw(win.begin, win.end, "span")}
      {draw(win.activeStart, win.activeEnd, "core")}
    </>
  )
}

/**
 * Eyalet başına iki ince şerit (üstte ekim, altta hasat), on iki aylık eksen, bugün çizgisi.
 * `data-png` ExportPngButton'un çizeceği yüzeyi işaretler; yazı ve çubuk renkleri hesaplanmış
 * stilden PNG'ye geçer. Ekran okuyucu için ad ve bugünün sayıları `aria-label` ile `desc`te durur.
 */
export function GanttChart({ rows, today, cropName }) {
  const { t, locale } = useLocale()
  const descId = useId()
  const months = monthLabels(locale)
  const bodyH = rows.length * ROW_H
  const height = HEAD_H + bodyH + FOOT_H
  const todayX = LABEL_W + PLOT_W * todayFraction(today)
  const labelX = Math.min(Math.max(todayX, LABEL_W + 18), W - 26)
  const [planted, harvested] = STAGES.map((stage) => countToday(rows, stage, dayIndexOfDate(today)))
  const summary = t("cbot.calendar.chart.summary", {
    plantedIn: planted.inside,
    plantedTotal: planted.total,
    harvestedIn: harvested.inside,
    harvestedTotal: harvested.total,
  })
  const tip = (row) =>
    STAGES.map((stage) => {
      const w = row[stage]
      return t("cbot.calendar.tip", {
        stage: t(`cbot.calendar.stage.${stage}`),
        span: monthDaySpan(locale, w.begin, w.end),
        active: monthDaySpan(locale, w.activeStart, w.activeEnd),
      })
    }).join(" · ")

  return (
    <svg
      data-png="calendar"
      className="cbot-cal-gantt"
      viewBox={`0 0 ${W} ${height}`}
      width="100%"
      role="img"
      aria-label={t("cbot.calendar.chart.aria", { crop: cropName })}
      aria-describedby={descId}
    >
      <desc id={descId}>{summary}</desc>

      {MONTH_START.map((start, m) => (
        <g key={m}>
          {m % 2 === 0 ? (
            <rect className="cbot-cal-band" x={x(start)} y={HEAD_H} width={x(start + MONTH_DAYS[m]) - x(start)} height={bodyH} />
          ) : null}
          <text
            className="t-callout cbot-cal-month"
            data-now={m === today.getMonth() ? "" : undefined}
            x={x(start + MONTH_DAYS[m] / 2)}
            y={HEAD_H - 8}
            textAnchor="middle"
          >
            {months[m]}
          </text>
        </g>
      ))}

      {STAGES.map((stage, i) => (
        <text key={stage} className="t-callout cbot-cal-caption" x={LABEL_W - 8} y={14 + i * 14} textAnchor="end">
          {t(`cbot.calendar.lane.${stage}`)}
        </text>
      ))}

      {rows.map((row, i) => {
        const top = HEAD_H + i * ROW_H
        return (
          <g key={row.state} className="cbot-cal-row">
            <title>{`${row.state} — ${tip(row)}`}</title>
            <rect className="cbot-cal-hit" x={0} y={top} width={W} height={ROW_H} />
            <line className="cbot-cal-rule" x1={0} x2={W} y1={top} y2={top} />
            <text className="t-callout cbot-cal-state" x={LABEL_W - 8} y={top + ROW_H / 2 + 4} textAnchor="end">
              {row.state}
            </text>
            {STAGES.map((stage) => (
              <Bars key={stage} win={row[stage]} y={top + LANE_Y[stage]} />
            ))}
          </g>
        )
      })}

      <line className="cbot-cal-today" x1={todayX} x2={todayX} y1={HEAD_H - 4} y2={HEAD_H + bodyH} />
      <text className="t-callout cbot-cal-today-label" x={labelX} y={10} textAnchor="middle">
        {t("cbot.calendar.legend.today")}
      </text>
    </svg>
  )
}
