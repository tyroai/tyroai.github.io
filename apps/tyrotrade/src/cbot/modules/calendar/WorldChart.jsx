import { useId } from "react"
import { useLocale } from "@/hooks/useLocale"
import { monthDaySpan, monthLabels } from "./format"
import { PHASES } from "./world"
import { countryName, seasonName } from "./worldTable"
import { MONTH_DAYS, MONTH_START, YEAR_DAYS, dayIndex, todayFraction, windowSegments } from "./windows"

const W = 960
const LABEL_W = 214
const SHARE_W = 64
const PLOT_W = W - LABEL_W - SHARE_W - 8
const HEAD_H = 36
const ROW_H = 24
const GAP_H = 6
const BAR_H = 12
const BAR_R = 3

const x = (index) => LABEL_W + (PLOT_W * index) / YEAR_DAYS

function layout(countries) {
  const rows = []
  let y = HEAD_H
  countries.forEach((c, ci) => {
    if (ci > 0) y += GAP_H
    c.seasons.forEach((s, si) => {
      rows.push({ country: c, season: s, first: si === 0, y })
      y += ROW_H
    })
  })
  return { rows, bottom: y }
}

function Phase({ phase, win, y }) {
  if (!win) return null
  return windowSegments(dayIndex(win.begin), dayIndex(win.end)).map(([a, b], i) => (
    <rect
      key={`${phase}${i}`}
      className="cbot-cal-phase"
      data-phase={phase}
      x={x(a)}
      y={y}
      width={x(b + 1) - x(a)}
      height={BAR_H}
      rx={BAR_R}
    />
  ))
}

export function WorldChart({ countries, today, cropName }) {
  const { t, locale } = useLocale()
  const descId = useId()
  const months = monthLabels(locale)
  const { rows, bottom } = layout(countries)
  const height = bottom + 8
  const todayX = LABEL_W + PLOT_W * todayFraction(today)
  const labelX = Math.min(Math.max(todayX, LABEL_W + 18), LABEL_W + PLOT_W - 18)
  const tip = (s) =>
    PHASES.filter((p) => s[p])
      .map((p) => t("cbot.calendar.world.tip", { phase: t(`cbot.calendar.phase.${p}`), span: monthDaySpan(locale, s[p].begin, s[p].end) }))
      .join(" · ")

  return (
    <svg
      data-png="calendar-world"
      className="cbot-cal-gantt"
      viewBox={`0 0 ${W} ${height}`}
      width="100%"
      role="img"
      aria-label={t("cbot.calendar.world.chart.aria", { crop: cropName })}
      aria-describedby={descId}
    >
      <desc id={descId}>{rows.map((r) => `${countryName(t, r.country.cc)} ${seasonName(t, r.season.season)}: ${tip(r.season)}`).join(". ")}</desc>

      {MONTH_START.map((start, m) => (
        <g key={m}>
          {m % 2 === 0 ? (
            <rect className="cbot-cal-band" x={x(start)} y={HEAD_H} width={x(start + MONTH_DAYS[m]) - x(start)} height={bottom - HEAD_H} />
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
      <text className="t-callout cbot-cal-caption" x={W - 4} y={HEAD_H - 8} textAnchor="end">
        {t("cbot.calendar.world.chart.share")}
      </text>

      {rows.map(({ country, season, first, y }) => {
        const name = countryName(t, country.cc)
        const sub = seasonName(t, season.season)
        return (
          <g key={`${country.cc}-${season.season ?? "all"}`} className="cbot-cal-row">
            <title>{`${name}${sub ? ` · ${sub}` : ""} — ${tip(season)}`}</title>
            <rect className="cbot-cal-hit" x={0} y={y} width={W} height={ROW_H} />
            {first ? <line className="cbot-cal-rule" x1={0} x2={W} y1={y - GAP_H / 2} y2={y - GAP_H / 2} /> : null}
            {first ? (
              <text className="t-callout cbot-cal-state" x={4} y={y + ROW_H / 2 + 4}>
                {name}
              </text>
            ) : null}
            {sub ? (
              <text className="t-callout cbot-cal-season" x={LABEL_W - 8} y={y + ROW_H / 2 + 4} textAnchor="end">
                {sub}
              </text>
            ) : null}
            {PHASES.map((p) => (
              <Phase key={p} phase={p} win={season[p]} y={y + (ROW_H - BAR_H) / 2} />
            ))}
            {season.share != null ? (
              <text className="t-callout num cbot-cal-state" x={W - 4} y={y + ROW_H / 2 + 4} textAnchor="end">
                {t("cbot.calendar.pct", { v: season.share })}
              </text>
            ) : null}
          </g>
        )
      })}

      <line className="cbot-cal-today" x1={todayX} x2={todayX} y1={HEAD_H - 4} y2={bottom} />
      <text className="t-callout cbot-cal-today-label" x={labelX} y={10} textAnchor="middle">
        {t("cbot.calendar.legend.today")}
      </text>
    </svg>
  )
}
