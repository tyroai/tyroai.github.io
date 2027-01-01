import { TileTray } from "./summary/TileTray"
import { useSummaryTiles } from "./summary/useSummaryTiles"

export function SummaryTiles({
  data,
  summary,
  year,
  accrual = null,
  loading,
  header,
  bare = false,
  className,
}) {
  const erp = useSummaryTiles({ data, summary, year, accrual })
  return (
    <TileTray
      tiles={erp.tiles}
      summary={erp}
      accrual={accrual}
      loading={loading || !data}
      header={header}
      bare={bare}
      className={className}
    />
  )
}
