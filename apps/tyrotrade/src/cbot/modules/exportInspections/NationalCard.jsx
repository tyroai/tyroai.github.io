import { useMemo, useRef, useState } from "react"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { Card, CardFoot, Controls, Field, Note, Segmented, Term } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"
import { weekChartLines } from "../exportSales/chartModel"
import { myLabel } from "../exportSales/numeric"
import { WeekLines } from "../exportSales/WeekLines"
import { InspTable } from "./InspTable"
import { nationalSeries, nationalWeekly } from "./inspectionsLogic"
import { nationalCells, nationalColumns, pngTable } from "./nationalTable"

const MODES = ["weekly", "cumulative"]
const MODE_KEY = { weekly: "cbot.exportInspections.mode.weekly", cumulative: "cbot.exportInspections.mode.cumulative" }
const TITLE_KEY = {
  weekly: "cbot.exportInspections.national.title.weekly",
  cumulative: "cbot.exportInspections.national.title.cumulative",
}

/**
 * Ulusal haftalık yükleme: pazarlama haftasına göre çizgiler ya da haftalık tablo.
 * `freshness` (veri yaşı satırı) ve `stale` (son yenileme başarısız) görünümden gelir; iki kart aynı veriyi gösterir.
 */
export function NationalCard({ rows, my, product, productName, freshness, stale }) {
  const { t } = useLocale()
  const [view, setView] = useState("chart")
  const [mode, setMode] = useState("weekly")
  const chartRef = useRef(null)
  const series = useMemo(() => nationalSeries(rows, mode), [rows, mode])
  const weekly = useMemo(() => nationalWeekly(rows), [rows])
  const chartMode = view === "chart"
  const columns = nationalColumns(t)
  const lines = weekChartLines(my, t("cbot.exportInspections.col.avg5"))
  const cells = nationalCells(weekly, t)
  const title = t(chartMode ? TITLE_KEY[mode] : "cbot.exportInspections.national.title.table")
  const pngTitle = t("cbot.exportInspections.national.title", { product: productName, my: myLabel(my) })

  return (
    <Card
      title={title}
      subtitle={
        <>
          {productName} · {t("cbot.exportInspections.national.scope")} ·{" "}
          <Term id="inspMy">{t("cbot.exportInspections.myName", { my: myLabel(my) })}</Term>
        </>
      }
      actions={
        <>
          <ViewToggle value={view} onChange={setView} />
          <ExportPngButton
            kind={chartMode ? "chart" : "table"}
            containerRef={chartRef}
            table={pngTable(columns, cells)}
            legend={lines}
            title={pngTitle}
            subtitle={chartMode ? t(MODE_KEY[mode]) : t("cbot.exportInspections.national.tableSubtitle")}
            source={t("cbot.exportInspections.source")}
            name={`export-inspections-${product}-national-${view}`}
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
          ]}
          more={[
            t("cbot.exportInspections.unit"),
            chartMode ? t("cbot.exportInspections.chart.axisNote") : null,
            <>
              <Term id="inspMy">{t("cbot.exportInspections.note.split.lead")}</Term> {t("cbot.exportInspections.note.split.text")}
            </>,
          ]}
        />
      }
    >
      {stale ? <Note tone="warn">{t("cbot.exportInspections.stale")}</Note> : null}
      {chartMode ? (
        <>
          <Controls>
            <Field label={t("cbot.exportInspections.mode.label")}>
              <Segmented
                value={mode}
                onChange={setMode}
                label={t("cbot.exportInspections.mode.label")}
                options={MODES.map((m) => ({ value: m, label: t(MODE_KEY[m]) }))}
              />
            </Field>
          </Controls>
          <WeekLines
            data={series}
            lines={lines}
            unit="MT"
            chartRef={chartRef}
            weekKey="cbot.exportInspections.weekLabel"
            title={`${title} · ${pngTitle}`}
          />
        </>
      ) : (
        <InspTable columns={columns} rows={cells} marked={0} caption={title} />
      )}
    </Card>
  )
}
