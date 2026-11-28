import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { domainStyle } from "@/cbot/domains"
import { kpiIcon } from "@/cbot/icons"
import { cbotPage } from "@/cbot/routes"
import { Insight, Kpi, KpiGrid, Note, Rich, Skeleton } from "@/cbot/ui"
import { useProductName } from "@/cbot/useProductName"
import { useLocale } from "@/hooks/useLocale"
import { useBoard } from "./useBoard"

/** Sayfa bağlantısı seçili ürünü taşır: Dashboard'dan sayfaya geçince ürün değişmez. */
const hrefOf = (page, product, link) => `${page.path}?p=${product}${link ? `&${link}` : ""}`

function BoardKpi({ card, product }) {
  const { t } = useLocale()
  const page = cbotPage(card.pageId)
  if (card.status === "loading") return <Skeleton height="12.5rem" />
  const { item } = card
  const base = { icon: kpiIcon(page.id, product), domain: page.domain, to: hrefOf(page, product, item?.link) }
  if (!item) {
    // Okunamadı ile "veri yok" ayrı söylenir: soramadık ≠ yok.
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

/** Kahraman cümlenin altındaki öne çıkanlar: her biri kendi sayfasına gider, noktası alan renginde. */
function Highlights({ stories, product }) {
  const { t } = useLocale()
  return (
    <div className="cbot-highlights-group">
      <h2 className="cbot-highlights-title t-head">{t("cbot.dashboard.stories")}</h2>
      <ul className="cbot-highlights t-body" aria-label={t("cbot.dashboard.stories")}>
        {stories.map((s) => {
          const page = cbotPage(s.pageId)
          return (
            <li key={s.coverage} style={domainStyle(page.domain)}>
              <Link to={hrefOf(page, product)}>
                <span>
                  <Rich>{s.text}</Rich>
                </span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Dashboard gövdesi: son verilerin cümleleri (çerçevesiz Insight bloğu), altı veri setinin ana göstergesi, yayınlanmayanlar. */
export function Board({ product }) {
  const { t } = useLocale()
  const { name } = useProductName(product)
  const { cards, stories, unpublished, loading } = useBoard(product)
  if (loading) {
    return (
      <>
        <Skeleton height="11rem" />
        <KpiGrid>
          {cards.map((c) => (
            <Skeleton key={c.coverage} height="12.5rem" />
          ))}
        </KpiGrid>
      </>
    )
  }
  const [lead, ...rest] = stories
  const leadPage = lead ? cbotPage(lead.pageId) : null
  return (
    <>
      <Insight
        domain={leadPage?.domain}
        label={t("cbot.insight.label")}
        hint={t("cbot.insight.auto")}
        read={lead?.read}
        tips={lead?.tips}
        extra={rest.length > 0 ? <Highlights stories={rest} product={product} /> : null}
      >
        {lead ? lead.text : t("cbot.dashboard.hero.empty", { product: name })}
      </Insight>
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
