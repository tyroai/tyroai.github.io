import { useLocale } from "@/hooks/useLocale"
import { formatDate } from "@/freight/lib/format"

export function Freshness({ period, releasedAt, fetchedAt }) {
  const { t } = useLocale()
  const items = [
    [t("cbot.fresh.period"), period],
    [t("cbot.fresh.released"), releasedAt],
    [t("cbot.fresh.fetched"), fetchedAt],
  ].filter(([, v]) => v)
  if (items.length === 0) return null
  return (
    <p className="cbot-fresh t-callout l2">
      {items.map(([label, value]) => (
        <span key={label}>
          {label} <b className="num">{formatDate(value)}</b>
        </span>
      ))}
    </p>
  )
}
