import { DataState } from "@/cbot/components/DataState"
import { Freshness } from "@/cbot/components/Freshness"
import { useCbotData } from "@/cbot/data/useCbotData"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { useLocale } from "@/hooks/useLocale"
import { inspectionDest, inspectionRows, nationalFigures } from "./inspectionsLogic"
import { DestinationCard } from "./DestinationCard"
import { NationalCard } from "./NationalCard"

/** Export Inspections sayfası ve Ürün Sayfası kartı: ulusal haftalık yükleme ve hedef ülke sıralaması (MT). */
export function ExportInspectionsView({ product }) {
  const { t } = useLocale()
  const inspections = useCbotData("export-inspections")
  const manifest = useCbotData("manifest")
  const rows = inspectionRows(inspections.data, product)
  const figures = rows ? nationalFigures(rows) : null

  if (inspections.status !== "ready" || !figures) {
    return <DataState status={inspections.status} empty={inspections.status === "ready"} />
  }

  const entry = manifest.data?.sources?.exportInspections
  const productName = t(PRODUCT_LABEL_KEY[product])
  return (
    <>
      <NationalCard
        rows={rows}
        my={figures.my}
        product={product}
        productName={productName}
        stale={entry?.status === "error"}
        freshness={
          <Freshness
            period={figures.date}
            releasedAt={inspections.data.period === figures.date ? inspections.data.releasedAt : null}
            fetchedAt={entry?.fetchedAt}
          />
        }
      />
      <DestinationCard dest={inspectionDest(inspections.data, product)} rows={rows} product={product} productName={productName} />
    </>
  )
}
