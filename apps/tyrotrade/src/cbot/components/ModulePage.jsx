import { CbotPage } from "@/cbot/components/CbotPage"
import { DataState } from "@/cbot/components/DataState"
import { HeadlineStrip } from "@/cbot/components/HeadlineStrip"
import { ProductPicker } from "@/cbot/components/ProductPicker"
import { PRODUCT_COVERAGE } from "@/cbot/products"
import { cbotPage } from "@/cbot/routes"
import { useEyebrow } from "@/cbot/useEyebrow"
import { useProduct } from "@/cbot/useProduct"
import { useLocale } from "@/hooks/useLocale"

/**
 * Tek veri setinin sayfası: başlık (simge + ad + sade açıklama) + ürün seçici + özet (cümle ve
 * göstergeler) + modülün görünümü. Ürün bu veri setinde yayınlanmıyorsa görünüm ve özet çizilmez,
 * "yayınlanmıyor" notu çıkar. Başlık, açıklama ve alan rengi sayfa kaydından (`routes.ts`) gelir.
 */
export function ModulePage({ pageId, coverage, View, useHeadline }) {
  const { t } = useLocale()
  const [product, setProduct] = useProduct()
  const meta = cbotPage(pageId)
  const eyebrow = useEyebrow(pageId, product)
  const covered = PRODUCT_COVERAGE[coverage].includes(product)
  return (
    <CbotPage
      domain={meta.domain}
      eyebrow={eyebrow}
      title={t(meta.labelKey)}
      about={t(meta.aboutKey)}
      actions={<ProductPicker value={product} onChange={setProduct} />}
    >
      {covered ? (
        <>
          <HeadlineStrip pageId={pageId} coverage={coverage} product={product} useHeadline={useHeadline} />
          <View product={product} />
        </>
      ) : (
        <DataState status="ready" empty emptyKey="cbot.product.na" emptyVars={{ data: t(meta.labelKey) }} />
      )}
    </CbotPage>
  )
}
