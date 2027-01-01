import { kpiIcon } from "@/cbot/icons"
import { cbotPage } from "@/cbot/routes"
import { Kpi, KpiGrid, Note, Skeleton } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"
import { useBoard } from "./useBoard"

const hrefOf = (page, product, link) => `${page.path}?p=${product}${link ? `&${link}` : ""}`

function BoardKpi({ card, product }) {
  const { t } = useLocale()
  const page = cbotPage(card.pageId)
  if (card.status === "loading") return <Skeleton height="12.5rem" />
  const { item } = card
  const base = { icon: kpiIcon(page.id, product), domain: page.domain, to: hrefOf(page, product, item?.link) }
  if (!item) {
    const note = t(card.status === "error" ? "cbot.state.errorTitle" : "cbot.state.empty")
    return <Kpi {...base} label={t(page.labelKey)} value={null} deltaLabel={note} />
  }
  return (
    <Kpi
      {...base}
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
  )
}

export function Board({ product }) {
  const { t } = useLocale()
  const { cards, unpublished, loading } = useBoard(product)
  if (loading) {
    return (
      <KpiGrid>
        {cards.map((c) => (
          <Skeleton key={c.coverage} height="12.5rem" />
        ))}
      </KpiGrid>
    )
  }
  return (
    <>
      <KpiGrid>
        {cards.map((card) => (
          <BoardKpi key={card.coverage} card={card} product={product} />
        ))}
      </KpiGrid>
      {unpublished.length > 0 ? (
        <Note>{t("cbot.dashboard.unpublished", { list: unpublished.map((id) => t(cbotPage(id).labelKey)).join(", ") })}</Note>
      ) : null}
    </>
  )
}
