import { useMemo, useRef, useState } from "react"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { Card, CardFoot, Controls, Field, Note, Segmented, Term } from "@/cbot/ui"
import { formatNumber } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { myLabel } from "../exportSales/numeric"
import { SeasonField, SeasonLegend } from "../exportSales/SeasonControls"
import { seasonSheet } from "../exportSales/seasons"
import { useSeasonChart } from "../exportSales/useSeasonChart"
import { WeekLines } from "../exportSales/WeekLines"
import { InspTable } from "./InspTable"
import { indexNational, nationalReader, nationalWeekly } from "./inspectionsLogic"
import { histYearsOf, nationalCells, nationalColumns, pngTable } from "./nationalTable"

const MODES = ["weekly", "cumulative"]
const MODE_KEY = { weekly: "cbot.exportInspections.mode.weekly", cumulative: "cbot.exportInspections.mode.cumulative" }
const TITLE_KEY = {
  weekly: "cbot.exportInspections.national.title.weekly",
  cumulative: "cbot.exportInspections.national.title.cumulative",
}
const TABLE_KEY = {
  weekly: "cbot.exportInspections.national.title.table.weekly",
  cumulative: "cbot.exportInspections.national.title.table.cumulative",
}
const MMT_DIGITS = 3

export function NationalCard({ rows, product, productName, freshness, stale }) {
  const { t } = useLocale()
  const [view, setView] = useState("table")
  const [mode, setMode] = useState("weekly")
  const chartRef = useRef(null)
  const idx = useMemo(() => indexNational(rows), [rows])
  const read = useMemo(() => {
    const mt = nationalReader(idx, mode)
    return (my, week) => {
      const v = mt(my, week)
      return v === null ? null : v / 1e6
    }
  }, [idx, mode])
  const season = useSeasonChart(rows, read, {
    avgLabel: t("cbot.exportInspections.col.avg5"),
    avg3Label: t("cbot.exportInspections.col.avg3"),
    lastYearLabel: t("cbot.exportSales.season.lastYear"),
  })
  const weekly = useMemo(() => nationalWeekly(rows, mode, season.my), [rows, mode, season.my])
  const chartMode = view === "chart"
  const columns = nationalColumns(t, mode, histYearsOf(weekly))
  const cells = nationalCells(weekly, t, mode)
  const title = t(chartMode ? TITLE_KEY[mode] : TABLE_KEY[mode])
  const pngTitle = t("cbot.exportInspections.national.title", { product: productName, my: myLabel(season.my) })
  const table = chartMode
    ? seasonSheet(season.data, season.lines, {
        weekLabel: t("cbot.exportInspections.col.week"),
        unit: "MMT",
        format: (v) => formatNumber(v, MMT_DIGITS),
      })
    : pngTable(columns, cells)

  return (
    <Card
      title={title}
      subtitle={
        <>
          {productName} · {t("cbot.exportInspections.national.scope")} ·{" "}
          <Term id="inspMy">{t("cbot.exportInspections.myName", { my: myLabel(season.my) })}</Term> · MMT
        </>
      }
      actions={
        <>
          <ViewToggle value={view} onChange={setView} />
          <ExportPngButton
            kind={chartMode ? "chart" : "table"}
            containerRef={chartRef}
            table={table}
            legend={season.visible}
            title={`${pngTitle} · ${title}`}
            subtitle={chartMode ? t("cbot.exportInspections.chart.subtitle") : t("cbot.exportInspections.national.tableSubtitle")}
            source={t("cbot.exportInspections.source")}
            name={`export-inspections-${product}-national-${mode}-${view}`}
          />
        </>
      }
      footer={
        <CardFoot
          meta={freshness}
          notes={[
            <>
              <Term id="inspInspections">{t("cbot.exportInspections.note.scope.lead")}</Term> {t("cbot.exportInspections.note.scope.text")}
            </>,
            chartMode ? t("cbot.exportSales.chart.missing") : null,
          ]}
          more={[
            t("cbot.exportInspections.unit"),
            chartMode ? t("cbot.exportInspections.chart.axisNote") : t("cbot.exportInspections.rangeNote"),
            <>
              <Term id="inspMy">{t("cbot.exportInspections.note.split.lead")}</Term> {t("cbot.exportInspections.note.split.text")}
            </>,
          ]}
        />
      }
    >
      {stale ? <Note tone="warn">{t("cbot.exportInspections.stale")}</Note> : null}
      <Controls>
        <Field label={t("cbot.exportInspections.mode.label")}>
          <Segmented
            value={mode}
            onChange={setMode}
            label={t("cbot.exportInspections.mode.label")}
            options={MODES.map((m) => ({ value: m, label: t(MODE_KEY[m]) }))}
          />
        </Field>
        <SeasonField seasons={season.seasons} value={season.my} onChange={season.setMy} />
      </Controls>
      {chartMode ? (
        <WeekLines
          data={season.data}
          lines={season.visible}
          unit="MMT"
          digits={MMT_DIGITS}
          chartRef={chartRef}
          weekKey="cbot.exportInspections.weekLabel"
          title={`${title} · ${pngTitle}`}
          legend={<SeasonLegend lines={season.lines} hidden={season.hidden} onToggle={season.toggle} />}
        />
      ) : (
        <InspTable columns={columns} rows={cells} marked={0} caption={title} />
      )}
    </Card>
  )
}
