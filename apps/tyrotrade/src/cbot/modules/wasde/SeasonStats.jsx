import { useLocale } from "@/hooks/useLocale"
import { statItems } from "./chartTable"
import { WINDOWS } from "./seasonStatsModel"

export function SeasonStats({ stats, fmt, decimals, unit, flag }) {
  const { t } = useLocale()
  if (!stats) return null
  const show = (v) => `${fmt.num(v, decimals)} ${unit}`
  const size = (key) => (key === "avg5" ? WINDOWS.short : WINDOWS.long)
  const caption = (key, stat) => {
    const span = stat.period ?? `${stat.from} – ${stat.to}`
    return stat.n < size(key) ? `${span} · ${t("cbot.wasde.stats.partial", { n: stat.n })}` : span
  }
  const items = [
    { key: "current", label: t("cbot.wasde.stats.current", { period: stats.current.period }), value: show(stats.current.value), cap: flag, main: true },
    ...statItems(stats).map(({ key, stat }) => ({ key, label: t(`cbot.wasde.stats.${key}`), value: show(stat.value), cap: caption(key, stat) })),
  ]
  return (
    <dl className="cbot-wasde-stats" aria-label={t("cbot.wasde.stats.label")}>
      {items.map((it) => (
        <div key={it.key}>
          <dt>{it.label}</dt>
          <dd className="cbot-wasde-stat-fig num" data-main={it.main || undefined}>
            {it.value}
          </dd>
          <dd className="cbot-wasde-stat-cap">{it.cap}</dd>
        </div>
      ))}
    </dl>
  )
}
