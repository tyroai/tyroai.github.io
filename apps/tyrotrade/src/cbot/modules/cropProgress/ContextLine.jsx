import { Fragment } from "react"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { Term } from "@/cbot/ui"
import { stageTermId } from "./terms"

/**
 * Kartın bağlam satırı: ürün · aşama · (isteğe bağlı) ek parçalar, " · " ile ayrılır. Aşama adı
 * jargon olabilir (ipeklenme, çukurlaşma…): ilk geçtiği bu satırda `Term` ile açıklanır.
 * `extra`: [ReactNode] — örn. haritada ölçünün adı.
 */
export function ContextLine({ product, selected, withCrop, fmt, extra = [] }) {
  const { t, crop, stage } = fmt
  const name = withCrop ? crop(selected.crop) : t(PRODUCT_LABEL_KEY[product])
  const parts = [
    name,
    <Term key="stage" id={stageTermId(selected.stage)}>
      {stage(selected.stage)}
    </Term>,
    ...extra,
  ]
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i ? " · " : null}
      {part}
    </Fragment>
  ))
}
