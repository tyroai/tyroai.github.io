import { useSearchParams } from "react-router-dom"
import { CbotPage } from "@/cbot/components/CbotPage"
import { DataState } from "@/cbot/components/DataState"
import { HeadlineStrip } from "@/cbot/components/HeadlineStrip"
import { ProductPicker } from "@/cbot/components/ProductPicker"
import { SectionHeading } from "@/cbot/components/SectionHeading"
import { CalendarView, useCalendarHeadline } from "@/cbot/modules/calendar"
import { CotView, useCotHeadline } from "@/cbot/modules/cot"
import { CropProgressView, useCropProgressHeadline } from "@/cbot/modules/cropProgress"
import { ExportInspectionsView, useExportInspectionsHeadline } from "@/cbot/modules/exportInspections"
import { ExportSalesView, useExportSalesHeadline } from "@/cbot/modules/exportSales"
import { WasdeView, useWasdeHeadline } from "@/cbot/modules/wasde"
import { domainStyle } from "@/cbot/domains"
import { PRODUCT_COVERAGE } from "@/cbot/products"
import { CBOT_GROUPS, cbotPage } from "@/cbot/routes"
import { Segmented } from "@/cbot/ui"
import { useEyebrow } from "@/cbot/useEyebrow"
import { useProduct } from "@/cbot/useProduct"
import { useLocale } from "@/hooks/useLocale"

const PAGE = cbotPage("cbot-products")

// Kenar çubuğundaki gruplarla aynı sorular: arz ve talep, ticaret akışı, piyasa.
const SECTIONS = [
  {
    id: "supply",
    items: [
      { coverage: "wasde", pageId: "cbot-wasde", View: WasdeView, useHeadline: useWasdeHeadline },
      { coverage: "cropProgress", pageId: "cbot-crop-map", View: CropProgressView, useHeadline: useCropProgressHeadline },
      { coverage: "calendar", pageId: "cbot-calendar", View: CalendarView, useHeadline: useCalendarHeadline },
    ],
  },
  {
    id: "trade",
    items: [
      { coverage: "exportSales", pageId: "cbot-export-sales", View: ExportSalesView, useHeadline: useExportSalesHeadline },
      { coverage: "exportInspections", pageId: "cbot-export-inspections", View: ExportInspectionsView, useHeadline: useExportInspectionsHeadline },
    ],
  },
  { id: "markets", items: [{ coverage: "cot", pageId: "cbot-cot", View: CotView, useHeadline: useCotHeadline }] },
]

function Block({ item, product }) {
  const { t } = useLocale()
  const covered = PRODUCT_COVERAGE[item.coverage].includes(product)
  return (
    <section className="cbot-block" style={domainStyle(cbotPage(item.pageId).domain)}>
      <SectionHeading pageId={item.pageId} product={product} />
      {covered ? (
        <>
          <HeadlineStrip pageId={item.pageId} coverage={item.coverage} product={product} useHeadline={item.useHeadline} compact />
          <item.View product={product} />
        </>
      ) : (
        <DataState status="ready" empty emptyKey="cbot.product.na" emptyVars={{ data: t(cbotPage(item.pageId).labelKey) }} />
      )}
    </section>
  )
}

/**
 * Bir ürünün bütün verileri, soruya göre üç sekmede: arz ve talep · ticaret akışı · piyasa. Sekme
 * adreste (`?s=`) durur; sayfa yenilense de paylaşılsa da aynı yere açılır.
 */
export function ProductsPage() {
  const { t } = useLocale()
  const [product, setProduct] = useProduct()
  const eyebrow = useEyebrow(PAGE.id, product)
  const [params, setParams] = useSearchParams()
  const section = SECTIONS.find((s) => s.id === params.get("s")) ?? SECTIONS[0]
  const setSection = (id) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set("s", id)
        return next
      },
      { replace: true },
    )
  return (
    <CbotPage
      domain={PAGE.domain}
      eyebrow={eyebrow}
      title={t(PAGE.labelKey)}
      about={t(PAGE.aboutKey)}
      actions={<ProductPicker value={product} onChange={setProduct} />}
    >
      <div>
        <Segmented
          value={section.id}
          onChange={setSection}
          label={t("cbot.products.sections")}
          options={SECTIONS.map((s) => ({ value: s.id, label: t(CBOT_GROUPS.find((g) => g.id === s.id).labelKey) }))}
        />
      </div>
      {section.items.map((item) => (
        <Block key={item.coverage} item={item} product={product} />
      ))}
    </CbotPage>
  )
}
