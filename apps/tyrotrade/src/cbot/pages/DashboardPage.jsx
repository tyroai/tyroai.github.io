import { CbotPage } from "@/cbot/components/CbotPage"
import { ProductPicker } from "@/cbot/components/ProductPicker"
import { SourceStatus } from "@/cbot/components/SourceStatus"
import { Board } from "@/cbot/dashboard/Board"
import { Kicker } from "@/cbot/dashboard/Intro"
import { ArchiveExcelButton } from "@/cbot/export/ArchiveExcelButton"
import { cbotPage } from "@/cbot/routes"
import { useProduct } from "@/cbot/useProduct"
import { useLocale } from "@/hooks/useLocale"

const PAGE = cbotPage("cbot-dashboard")

export function DashboardPage() {
  const { t } = useLocale()
  const [product, setProduct] = useProduct()
  return (
    <CbotPage
      eyebrow={<Kicker />}
      title={t(PAGE.labelKey)}
      hideTitle
      actions={
        <>
          <ProductPicker value={product} onChange={setProduct} />
          <ArchiveExcelButton product={product} />
        </>
      }
    >
      <Board product={product} />
      <SourceStatus />
    </CbotPage>
  )
}
