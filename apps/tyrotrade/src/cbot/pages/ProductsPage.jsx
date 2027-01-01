import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { CbotPage } from "@/cbot/components/CbotPage"
import { DataState } from "@/cbot/components/DataState"
import { ProductPicker } from "@/cbot/components/ProductPicker"
import { SectionHeading } from "@/cbot/components/SectionHeading"
import { ExcelAllButton } from "@/cbot/export/ExcelAllButton"
import { ExportRegistryContext } from "@/cbot/export/registry"
import { CalendarView } from "@/cbot/modules/calendar"
import { CotView } from "@/cbot/modules/cot"
import { CropProgressView } from "@/cbot/modules/cropProgress"
import { ExportInspectionsView } from "@/cbot/modules/exportInspections"
import { ExportSalesView } from "@/cbot/modules/exportSales"
import { WasdeView } from "@/cbot/modules/wasde"
import { domainStyle } from "@/cbot/domains"
import { PRODUCT_COVERAGE, PRODUCT_LABEL_KEY } from "@/cbot/products"
import { CBOT_GROUPS, cbotPage } from "@/cbot/routes"
import { Segmented } from "@/cbot/ui"
import { useEyebrow } from "@/cbot/useEyebrow"
import { useProduct } from "@/cbot/useProduct"
import { useLocale } from "@/hooks/useLocale"

const PAGE = cbotPage("cbot-products")

const SECTIONS = [
  {
    id: "supply",
    items: [
      { coverage: "wasde", pageId: "cbot-wasde", View: WasdeView },
      { coverage: "cropProgress", pageId: "cbot-crop-map", View: CropProgressView },
      { coverage: "calendar", pageId: "cbot-calendar", View: CalendarView },
    ],
  },
  {
    id: "trade",
    items: [
      { coverage: "exportSales", pageId: "cbot-export-sales", View: ExportSalesView },
      { coverage: "exportInspections", pageId: "cbot-export-inspections", View: ExportInspectionsView },
    ],
  },
  { id: "markets", items: [{ coverage: "cot", pageId: "cbot-cot", View: CotView }] },
]

function Block({ item, product }) {
  const { t } = useLocale()
  const covered = PRODUCT_COVERAGE[item.coverage].includes(product)
  return (
    <section className="cbot-block" style={domainStyle(cbotPage(item.pageId).domain)}>
      <SectionHeading pageId={item.pageId} product={product} />
      {covered ? (
        <item.View product={product} />
      ) : (
        <DataState status="ready" empty emptyKey="cbot.product.na" emptyVars={{ data: t(cbotPage(item.pageId).labelKey) }} />
      )}
    </section>
  )
}

export function ProductsPage() {
  const { t } = useLocale()
  const [product, setProduct] = useProduct()
  const eyebrow = useEyebrow(PAGE.id, product)
  const [params, setParams] = useSearchParams()
  const [sheets] = useState(() => new Map())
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
      { }
      <div className="cbot-controls cbot-products-bar">
        <Segmented
          value={section.id}
          onChange={setSection}
          label={t("cbot.products.sections")}
          options={SECTIONS.map((s) => ({ value: s.id, label: t(CBOT_GROUPS.find((g) => g.id === s.id).labelKey) }))}
        />
        <ExcelAllButton registry={sheets} name={`urun-${t(PRODUCT_LABEL_KEY[product])}`} />
      </div>
      <ExportRegistryContext.Provider value={sheets}>
        {SECTIONS.map((s) => (
          <div key={s.id} hidden={s.id !== section.id} className="cbot-stack">
            {s.items.map((item) => (
              <Block key={item.coverage} item={item} product={product} />
            ))}
          </div>
        ))}
      </ExportRegistryContext.Provider>
    </CbotPage>
  )
}
