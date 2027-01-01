import { Fragment } from "react"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { Term } from "@/cbot/ui"
import { cropYearOfSeries } from "./cropData"
import { stageTermId } from "./terms"

export function ContextLine({ product, selected, withCrop, fmt, extra = [] }) {
  const { t, crop, stage } = fmt
  const name = withCrop ? crop(selected.crop) : t(PRODUCT_LABEL_KEY[product])
  const parts = [
    name,
    <Term key="year" id="cropYear">
      {fmt.cropYear(cropYearOfSeries(selected))}
    </Term>,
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
