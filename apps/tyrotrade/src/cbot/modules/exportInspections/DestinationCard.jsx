import { useMemo, useRef, useState } from "react"
import Database01Icon from "@hugeicons/core-free-icons/Database01Icon"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { Card, CardFoot, Controls, EmptyState, Field, Segmented } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { seriesLine } from "../exportSales/format"
import { DestBars } from "./DestBars"
import { destBars, destCells, destColumns } from "./destTable"
import { InspTable } from "./InspTable"
import { destinationRanking } from "./inspectionsLogic"
import { pngTable } from "./nationalTable"

const BASES = ["week", "mytd"]
const BASIS_KEY = { week: "cbot.exportInspections.basis.week", mytd: "cbot.exportInspections.basis.mytd" }

/** Hedef ülke sıralaması: son hafta ya da sezon başından; tablo (tümü) ya da çubuk grafik (ilk 10). */
export function DestinationCard({ dest, rows, product, productName }) {
  const { t } = useLocale()
  const [view, setView] = useState("chart")
  const [basis, setBasis] = useState("mytd")
  const chartRef = useRef(null)
  const ranking = useMemo(() => destinationRanking(dest, rows, basis), [dest, rows, basis])
  const heading = t("cbot.exportInspections.dest.heading")

  if (!ranking?.rows.length) {
    return (
      <Card title={heading} bare>
        <EmptyState icon={Database01Icon}>{t("cbot.exportInspections.dest.empty")}</EmptyState>
      </Card>
    )
  }

  const chartMode = view === "chart"
  const columns = destColumns(t)
  const cells = destCells(ranking, t)
  const bars = destBars(ranking, basis)
  // Seri kuralı: güncel dönem ilk seri rengi, karşılaştırma ikinci (tasarım belgesi §5).
  const lines = [
    { key: "current", label: t(basis === "week" ? "cbot.exportInspections.col.thisWeek" : "cbot.exportInspections.col.mytd"), ...seriesLine(0) },
    { key: "compare", label: t(basis === "week" ? "cbot.exportInspections.col.lastYear" : "cbot.exportInspections.col.prevMytd"), ...seriesLine(1) },
  ]
  const period = `${t(BASIS_KEY[basis])} · ${formatDate(ranking.date)}`
  const subtitle = `${productName} · ${period}`

  return (
    <Card
      title={heading}
      subtitle={subtitle}
      actions={
        <>
          <ViewToggle value={view} onChange={setView} />
          <ExportPngButton
            kind={chartMode ? "chart" : "table"}
            containerRef={chartRef}
            table={pngTable(columns, cells)}
            legend={lines}
            title={t("cbot.exportInspections.dest.title", { product: productName })}
            subtitle={period}
            source={t("cbot.exportInspections.source")}
            name={`export-inspections-${product}-destinations-${view}`}
          />
        </>
      }
      footer={
        <CardFoot
          notes={[chartMode && ranking.rows.length > bars.length ? t("cbot.exportInspections.dest.chartNote", { n: bars.length }) : null]}
          more={[t("cbot.exportInspections.unit"), t("cbot.exportInspections.note.destination")]}
        />
      }
    >
      <Controls>
        <Field label={t("cbot.exportInspections.basis.label")}>
          <Segmented
            value={basis}
            onChange={setBasis}
            label={t("cbot.exportInspections.basis.label")}
            options={BASES.map((b) => ({ value: b, label: t(BASIS_KEY[b]) }))}
          />
        </Field>
      </Controls>
      {chartMode ? (
        <DestBars data={bars} lines={lines} chartRef={chartRef} title={`${heading} · ${subtitle}`} />
      ) : (
        <InspTable columns={columns} rows={cells} marked={ranking.other ? cells.length - 1 : undefined} caption={heading} />
      )}
    </Card>
  )
}
