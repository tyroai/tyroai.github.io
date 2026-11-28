import { CbotPage } from "@/cbot/components/CbotPage"
import { ProductPicker } from "@/cbot/components/ProductPicker"
import { SourceStatus } from "@/cbot/components/SourceStatus"
import { Board } from "@/cbot/dashboard/Board"
import { Greeting, Kicker } from "@/cbot/dashboard/Intro"
import { cbotPage } from "@/cbot/routes"
import { useProduct } from "@/cbot/useProduct"
import { useLocale } from "@/hooks/useLocale"

const PAGE = cbotPage("cbot-dashboard")

/** Dashboard: durum hapı + tarih, selamlama ve kısa açıklama başlıkta; öne çıkanlar ve göstergeler altında. */
export function DashboardPage() {
  const { t } = useLocale()
  const [product, setProduct] = useProduct()
  return (
    <CbotPage
      eyebrow={<Kicker />}
      title={<Greeting />}
      about={t(PAGE.aboutKey)}
      actions={<ProductPicker value={product} onChange={setProduct} />}
    >
      <Board product={product} />
      <SourceStatus />
    </CbotPage>
  )
}
