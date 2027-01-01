import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { NextCell, StateChip, StaticNote } from "./cells"
import { formatDuration, formatRelease } from "./useDataStatus"

const LEGEND = [
  ["ok", "cbot.ds.legend.ok"],
  ["warn", "cbot.ds.legend.warn"],
  ["error", "cbot.ds.legend.late"],
]

function splitSource(text) {
  const i = text.indexOf(" · ")
  return i < 0 ? { name: text, provider: "" } : { name: text.slice(i + 3), provider: text.slice(0, i) }
}

function Source({ row }) {
  const { t } = useLocale()
  const { name, provider } = splitSource(t(`cbot.dashboard.src.${row.id}`))
  const period = row.period ? t("cbot.ds.period", { date: formatDate(row.period) }) : null
  return (
    <div className="cbot-ds-src" role="rowheader">
      <span className="cbot-ds-dot" data-tone={row.tone} aria-hidden="true" />
      <span className="cbot-ds-two">
        <span className="cbot-ds-name">{name}</span>
        <span className="cbot-ds-sub">{[provider, period].filter(Boolean).join(" · ")}</span>
      </span>
    </div>
  )
}

function Updated({ row }) {
  const { t, locale } = useLocale()
  if (row.state === "static") return <StaticNote part="updated" />
  if (row.state === "none" || !row.releasedAt) return <span className="cbot-ds-dim">—</span>
  const age = row.ageMs != null && row.ageMs >= 0 ? t("cbot.ds.ago", { dur: formatDuration(row.ageMs, t) }) : null
  return (
    <span className="cbot-ds-two">
      <span className="num">{formatRelease(row.releasedAt, locale, t).tr}</span>
      {age ? <span className="cbot-ds-sub num">{age}</span> : null}
    </span>
  )
}

function State({ row }) {
  const { t } = useLocale()
  const ms = row.remainingMs
  const dur = ms == null ? null : formatDuration(Math.abs(ms), t)
  const left =
    dur == null ? null : ms >= 0 ? t("cbot.ds.left", { dur }) : t(row.state === "late" ? "cbot.ds.overdue" : "cbot.ds.ago", { dur })
  return (
    <div className="cbot-ds-state" role="cell">
      <StateChip row={row} />
      {left ? <span className="cbot-ds-sub num">{left}</span> : null}
    </div>
  )
}

export function DataStatusPanel({ status, rows, focusId }) {
  const { t } = useLocale()
  return (
    <div className="cbot-ds-panel">
      <div className="cbot-ds-head">
        <p className="cbot-ds-title">{t("cbot.ds.title")}</p>
        <p className="cbot-ds-sub">{t("cbot.ds.note")}</p>
      </div>
      {rows.length === 0 ? (
        <p className="cbot-ds-sub">{t(status === "error" ? "cbot.ds.failed" : "cbot.ds.loading")}</p>
      ) : (
        <div className="cbot-ds-list" role="table" aria-label={t("cbot.ds.title")}>
          <div className="cbot-ds-row cbot-ds-row-head" role="row">
            <span role="columnheader">{t("cbot.ds.col.source")}</span>
            <span role="columnheader">{t("cbot.ds.col.updated")}</span>
            <span role="columnheader">{t("cbot.ds.col.next")}</span>
            <span role="columnheader" className="cbot-ds-end">
              {t("cbot.ds.col.status")}
            </span>
          </div>
          {rows.map((row) => (
            <div key={row.id} className="cbot-ds-row" role="row" aria-current={row.id === focusId ? "true" : undefined}>
              <Source row={row} />
              <div role="cell" data-label={t("cbot.ds.col.updated")}>
                <Updated row={row} />
              </div>
              <div role="cell" data-label={t("cbot.ds.col.next")}>
                {row.state === "none" ? <span className="cbot-ds-dim">—</span> : <NextCell row={row} />}
              </div>
              <State row={row} />
            </div>
          ))}
        </div>
      )}
      <div className="cbot-ds-foot">
        <ul className="cbot-ds-legend">
          {LEGEND.map(([tone, key]) => (
            <li key={tone}>
              <span className="cbot-ds-dot" data-tone={tone} aria-hidden="true" />
              {t(key)}
            </li>
          ))}
        </ul>
        <p className="cbot-ds-sub">{t("cbot.ds.legend.estimated")}</p>
        {rows.some((r) => r.error) ? <p className="cbot-ds-sub">{t("cbot.ds.errorNote")}</p> : null}
      </div>
    </div>
  )
}
