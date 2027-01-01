import { useMemo } from "react"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Card, CardFoot, Term } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { CotTable } from "./CotTable"
import { historyStats } from "./history"
import { buildHistoryTable, coverageNote } from "./historyModel"
import { pngTable } from "./tableModel"
import { BASIS_TERM } from "./terms"
import { useCotFormat } from "./useCotFormat"

const SOURCE = "CFTC · Disaggregated COT"

export function HistoryCard({ series, basis, scope, name }) {
  const { t } = useLocale()
  const fmt = useCotFormat()
  const stats = useMemo(() => historyStats(series), [series])
  if (!stats) return null
  const model = buildHistoryTable(stats, fmt, t)
  const basisName = t(`cbot.cot.basis.${basis}`)
  const title = t("cbot.cot.hist.title")
  const date = formatDate(stats.period)
  return (
    <Card
      title={title}
      subtitle={
        <>
          {scope} · <Term id={BASIS_TERM[basis]}>{basisName}</Term> · {t("cbot.cot.hist.asOf", { date })}
        </>
      }
      actions={
        <ExportPngButton
          kind="table"
          table={pngTable(model)}
          title={`${scope} · ${title}`}
          subtitle={`${basisName} · ${date}`}
          source={`${SOURCE} · ${t("cbot.cot.sourceUnit")}`}
          name={`${name}-history`}
        />
      }
      footer={
        <CardFoot
          notes={[t("cbot.cot.sourceLine"), coverageNote(stats, fmt, t)]}
          more={[t("cbot.cot.hist.method"), t("cbot.cot.hist.notSignal")]}
        />
      }
    >
      <CotTable model={model} label={title} />
    </Card>
  )
}
