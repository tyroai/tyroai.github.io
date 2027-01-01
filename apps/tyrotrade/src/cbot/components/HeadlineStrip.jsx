import { kpiIcon } from "@/cbot/icons"
import { cbotPage } from "@/cbot/routes"
import { Kpi, KpiGrid, Skeleton } from "@/cbot/ui"

const MAX = 3

export function HeadlineStrip({ pageId, product, useHeadline }) {
  const { status, items } = useHeadline(product)
  if (status === "loading") return <Skeleton height="12rem" />
  const shown = items.filter((i) => i.value !== null && i.value !== undefined).slice(0, MAX)
  if (status !== "ready" || shown.length === 0) return null
  const page = cbotPage(pageId)
  return (
    <KpiGrid cols={MAX}>
      {shown.map((item) => (
        <Kpi
          key={item.id}
          icon={kpiIcon(pageId, product)}
          domain={page.domain}
          to={item.link ? `${page.path}?p=${product}&${item.link}` : undefined}
          label={item.label}
          value={item.value}
          unit={item.unit}
          delta={item.delta}
          deltaDir={item.deltaDir}
          deltaLabel={item.deltaLabel}
          meter={item.meter}
          spark={item.spark}
          sparkInfo={item.sparkInfo}
        />
      ))}
    </KpiGrid>
  )
}
