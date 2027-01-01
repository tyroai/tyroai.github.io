import { useMemo, useRef, useState } from "react"
import Database01Icon from "@hugeicons/core-free-icons/Database01Icon"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { Card, CardFoot, Controls, EmptyState, Field, Segmented } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { averageLine, seriesLine } from "../exportSales/format"
import { myLabel } from "../exportSales/numeric"
import { SeasonField, SeasonLegend } from "../exportSales/SeasonControls"
import { DestBars } from "./DestBars"
import { destinationRanking, destSeasons } from "./destLogic"
import { destBars, destCells, destColumns } from "./destTable"
import { InspTable } from "./InspTable"
import { indexNational } from "./inspectionsLogic"
import { pngTable } from "./nationalTable"

const BASES = ["week", "mytd"]
const BASIS_KEY = { week: "cbot.exportInspections.basis.week", mytd: "cbot.exportInspections.basis.mytd" }
const BAR_LIMIT = 10

export function DestinationCard({ dest, rows, product, productName }) {
  const { t } = useLocale()
  const [view, setView] = useState("table")
  const [basis, setBasis] = useState("mytd")
  const [picked, setPicked] = useState(null)
  const [hidden, setHidden] = useState(() => new Set())
  const chartRef = useRef(null)
  const seasons = useMemo(() => destSeasons(dest, indexNational(rows)), [dest, rows])
  const my = seasons.includes(picked) ? picked : (seasons[0] ?? null)
  const ranking = useMemo(() => (my === null ? null : destinationRanking(dest, rows, basis, my)), [dest, rows, basis, my])
  const heading = t("cbot.exportInspections.dest.heading")

  if (!ranking?.rows.length) {
    return (
      <Card title={heading} bare>
        <EmptyState icon={Database01Icon}>{t("cbot.exportInspections.dest.empty")}</EmptyState>
      </Card>
    )
  }

  const chartMode = view === "chart"
  const week = basis === "week"
  const columns = destColumns(t, basis)
  const cells = destCells(ranking, t)
  const lines = [
    { key: "current", label: `${myLabel(my)} · ${t(week ? "cbot.exportInspections.col.thisWeek" : "cbot.exportInspections.col.mytd")}`, ...seriesLine(0), kind: "box", fixed: true },
    { key: "lastYear", label: `${myLabel(my - 1)} · ${t("cbot.exportSales.season.lastYear")}`, ...seriesLine(1), kind: "box" },
    { key: "avg5", label: t("cbot.exportInspections.col.avg5"), ...averageLine, kind: "box" },
  ]
  const visible = lines.filter((l) => l.fixed || !hidden.has(l.key))
  const bars = destBars(ranking, BAR_LIMIT, t("cbot.exportInspections.dest.unknown"))
  const period = t("cbot.exportInspections.dest.period", {
    basis: t(BASIS_KEY[basis]),
    my: myLabel(my),
    week: ranking.week,
    date: formatDate(ranking.date),
  })
  const subtitle = `${productName} · ${period}`
  const toggle = (key) =>
    setHidden((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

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
            legend={visible}
            title={t("cbot.exportInspections.dest.title", { product: productName })}
            subtitle={period}
            source={t("cbot.exportInspections.source")}
            name={`export-inspections-${product}-destinations-${basis}-${view}`}
          />
        </>
      }
      footer={
        <CardFoot
          notes={[
            chartMode ? t("cbot.exportInspections.dest.chartNote", { n: Math.min(BAR_LIMIT, ranking.rows.length) }) : null,
            ranking.total.avg5 === null ? t("cbot.exportInspections.dest.noAvg") : null,
          ]}
          more={[t("cbot.exportInspections.unit"), t("cbot.exportInspections.dest.unknownNote"), t("cbot.exportInspections.note.destination")]}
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
        <SeasonField seasons={seasons} value={my} onChange={setPicked} />
      </Controls>
      {chartMode ? (
        <DestBars
          data={bars}
          lines={visible}
          chartRef={chartRef}
          title={`${heading} · ${subtitle}`}
          legend={<SeasonLegend lines={lines} hidden={hidden} onToggle={toggle} />}
        />
      ) : (
        <InspTable columns={columns} rows={cells} marked={[cells.length - 2, cells.length - 1]} caption={heading} />
      )}
    </Card>
  )
}
