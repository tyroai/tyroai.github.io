import { useLocale } from "@/hooks/useLocale"
import { formatDate } from "@/freight/lib/format"

/**
 * Verinin yaşı: veri dönemi, resmî yayın günü ve bizim alma zamanımız ayrı alanlardır.
 * Kontrol saati veri dönemi değildir; bu yüzden üçü birbirine karıştırılmaz.
 */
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
