import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { formatDuration, formatRelease } from "./useDataStatus"
import "./dataStatus.css"


export function StateChip({ row }) {
  const { t } = useLocale()
  return (
    <span className="cbot-ds-chip" data-tone={row.tone} title={row.error ? t("cbot.ds.errorNote") : undefined}>
      {t(`cbot.ds.state.${row.state}`)}
    </span>
  )
}

export function PeriodCell({ row }) {
  return <span className="num">{row.period ? formatDate(row.period) : "—"}</span>
}

export function StaticNote({ part }) {
  const { t } = useLocale()
  return <span className="cbot-ds-sub">{t(`cbot.ds.static.${part}`)}</span>
}

export function UpdatedCell({ row }) {
  const { t, locale } = useLocale()
  if (row.state === "static") return <StaticNote part="updated" />
  if (row.state === "none") return <span>—</span>
  const fetched = row.fetchedAt ? new Date(row.fetchedAt) : null
  return (
    <span className="cbot-ds-two">
      <span className="num">{row.releasedAt ? formatRelease(row.releasedAt, locale, t).tr : "—"}</span>
      {fetched && !Number.isNaN(fetched.getTime()) ? (
        <span className="cbot-ds-sub num">{t("cbot.ds.fetched", { date: formatRelease(fetched, locale, t).tr })}</span>
      ) : null}
    </span>
  )
}

export function AgeCell({ row }) {
  const { t } = useLocale()
  return <span className="num">{row.ageMs != null && row.ageMs >= 0 ? formatDuration(row.ageMs, t) : "—"}</span>
}

export function NextCell({ row }) {
  const { t, locale } = useLocale()
  if (row.state === "static") return <StaticNote part="next" />
  if (row.state === "none") return <span>—</span>
  if (!row.target) return <span className="cbot-ds-tag">{t("cbot.ds.unknown")}</span>
  const when = formatRelease(row.target.at, locale, t)
  const tags = [
    row.behind && t("cbot.ds.awaited"),
    row.offSeason && t("cbot.ds.offSeason"),
    row.target.estimated && t("cbot.ds.estimated"),
  ].filter(Boolean)
  return (
    <span className="cbot-ds-two">
      <span className="num">{when.tr}</span>
      <span className="cbot-ds-sub num">
        {when.et}
        {tags.map((tag) => (
          <span key={tag} className="cbot-ds-tag">
            {tag}
          </span>
        ))}
      </span>
    </span>
  )
}

export function RemainingCell({ row }) {
  const { t } = useLocale()
  if (row.remainingMs == null) return <span>—</span>
  const dur = formatDuration(row.remainingMs, t)
  if (row.remainingMs >= 0) return <span className="num">{dur}</span>
  return <span className="num">{t(row.state === "late" ? "cbot.ds.overdue" : "cbot.ds.ago", { dur })}</span>
}
