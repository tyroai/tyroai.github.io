import { CbotPage } from "@/cbot/components/CbotPage"
import { DataState } from "@/cbot/components/DataState"
import { HeadlineStrip } from "@/cbot/components/HeadlineStrip"
import { ProductPicker } from "@/cbot/components/ProductPicker"
import { PRODUCT_COVERAGE } from "@/cbot/products"
import { cbotPage } from "@/cbot/routes"
import { useEyebrow } from "@/cbot/useEyebrow"
import { useProduct } from "@/cbot/useProduct"
import { useLocale } from "@/hooks/useLocale"

export function ModulePage({ pageId, coverage, View, useHeadline, lead = null }) {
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
          <HeadlineStrip pageId={pageId} product={product} useHeadline={useHeadline} />
          {lead}
          <View product={product} />
        </>
      ) : (
        <>
          {lead}
          <DataState status="ready" empty emptyKey="cbot.product.na" emptyVars={{ data: t(meta.labelKey) }} />
        </>
      )}
    </CbotPage>
  )
}
