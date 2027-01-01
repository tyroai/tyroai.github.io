import { useMemo, useRef, useState } from "react"
import { DataState } from "@/cbot/components/DataState"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Freshness } from "@/cbot/components/Freshness"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { useCbotData } from "@/cbot/data/useCbotData"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { Card, CardFoot, Note, Term } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"
import { CommitmentSplit } from "./CommitmentSplit"
import { CountryCard } from "./CountryCard"
import { fmtVol } from "./format"
import { myLabel } from "./numeric"
import { SalesChart } from "./SalesChart"
import { compareSales, salesReader, salesRows } from "./salesLogic"
import { SalesTable } from "./SalesTable"
import { METRIC_KEY, METRIC_TERM, salesColumns, salesDateLine, salesGroups, salesPngTable } from "./salesTableModel"
import { SeasonProgressCard } from "./SeasonProgressCard"
import { seasonSheet } from "./seasons"
import { TargetCard } from "./TargetCard"
import { useSeasonChart } from "./useSeasonChart"

const EXTRA_VIEWS = ["progress"]

export function ExportSalesView({ product }) {
  const { t } = useLocale()
  const sales = useCbotData("export-sales")
  const manifest = useCbotData("manifest")
  const [view, setView] = useState("chart")
  const [metric, setMetric] = useState("netSales")
  const chartRef = useRef(null)
  const rows = salesRows(sales.data, product)
  const snapshot = useMemo(() => compareSales(rows), [rows])
  const read = useMemo(() => salesReader(rows, metric), [rows, metric])
  const season = useSeasonChart(rows, read, {
    avgLabel: t("cbot.exportSales.col.avg5"),
    avg3Label: t("cbot.exportSales.col.avg3"),
    lastYearLabel: t("cbot.exportSales.season.lastYear"),
  })

  if (sales.status !== "ready" || !snapshot) {
    return <DataState status={sales.status} empty={sales.status === "ready"} />
  }

  const chartMode = view === "chart"
  const toggle = <ViewToggle value={view} onChange={setView} extra={EXTRA_VIEWS} />
  const entry = manifest.data?.sources?.exportSales
  const productName = t(PRODUCT_LABEL_KEY[product])
  const columns = salesColumns(snapshot, t)
  const groups = salesGroups(snapshot, t)
  const metricName = t(METRIC_KEY[metric])
  const tableTitle = t("cbot.exportSales.cardTitle", { product: productName, my: myLabel(snapshot.my), week: snapshot.week })
  const chartTitle = t("cbot.exportSales.chart.title", { product: productName, metric: metricName, my: myLabel(season.my) })
  const table = chartMode
    ? seasonSheet(season.data, season.lines, { weekLabel: t("cbot.exportSales.col.week"), unit: "MT", format: fmtVol })
    : salesPngTable(columns, groups)

  return (
    <>
      <CommitmentSplit snapshot={snapshot} />
      {view === "progress" ? (
        <SeasonProgressCard rows={rows} product={product} productName={productName} toggle={toggle} />
      ) : (
        <Card
          title={chartMode ? <Term id={METRIC_TERM[metric]}>{metricName}</Term> : t("cbot.exportSales.title.table")}
          subtitle={
            <>
              {productName} · <Term id="salesMy">{t("cbot.exportSales.myName", { my: myLabel(chartMode ? season.my : snapshot.my) })}</Term> ·{" "}
              {chartMode ? t("cbot.exportSales.chart.subtitle") : t("cbot.exportSales.weekLabel", { w: snapshot.week })}
            </>
          }
          actions={
            <>
              {toggle}
              <ExportPngButton
                kind={chartMode ? "chart" : "table"}
                containerRef={chartRef}
                table={table}
                legend={season.visible}
                title={chartMode ? chartTitle : tableTitle}
                subtitle={chartMode ? t("cbot.exportSales.chart.subtitle") : salesDateLine(snapshot, t)}
                source={t("cbot.exportSales.source")}
                name={`export-sales-${product}-${view}`}
              />
            </>
          }
          footer={
            <CardFoot
              meta={
                <Freshness
                  period={snapshot.date}
                  releasedAt={sales.data.period === snapshot.date ? sales.data.releasedAt : null}
                  fetchedAt={entry?.fetchedAt}
                />
              }
              notes={[
                snapshot.week === 1 ? (
                  <>
                    <Term id="salesNetSales">{t("cbot.exportSales.weekOne.lead")}</Term> {t("cbot.exportSales.weekOne.text")}
                  </>
                ) : null,
                chartMode ? t("cbot.exportSales.chart.missing") : null,
              ]}
              more={[
                t("cbot.exportSales.unit"),
                chartMode ? t("cbot.exportSales.chart.axisNote") : t("cbot.exportSales.rangeNote"),
                t("cbot.exportSales.noForecast"),
              ]}
            />
          }
        >
          {entry?.status === "error" ? <Note tone="warn">{t("cbot.exportSales.stale")}</Note> : null}
          {chartMode ? (
            <SalesChart metric={metric} onMetric={setMetric} season={season} chartRef={chartRef} title={chartTitle} />
          ) : (
            <SalesTable columns={columns} groups={groups} />
          )}
        </Card>
      )}
      <TargetCard snapshot={snapshot} rows={rows} product={product} productName={productName} />
      <CountryCard rows={rows} product={product} productName={productName} />
    </>
  )
}
