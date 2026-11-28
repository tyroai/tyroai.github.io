import { useMemo, useRef, useState } from "react"
import { DataState } from "@/cbot/components/DataState"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Freshness } from "@/cbot/components/Freshness"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { useCbotData } from "@/cbot/data/useCbotData"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { Card, CardFoot, Note, Term } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"
import { weekChartLines } from "./chartModel"
import { CommitmentSplit } from "./CommitmentSplit"
import { CountryNote } from "./CountryNote"
import { myLabel } from "./numeric"
import { SalesChart } from "./SalesChart"
import { compareSales, salesRows } from "./salesLogic"
import { SalesTable } from "./SalesTable"
import { METRIC_KEY, METRIC_TERM, salesColumns, salesDateLine, salesGroups, salesPngTable } from "./salesTableModel"

/** Export Sales sayfası ve Ürün Sayfası kartı: haftalık net satış, ihracat, sevk bekleyen satış, taahhüt (MT). */
export function ExportSalesView({ product }) {
  const { t } = useLocale()
  const sales = useCbotData("export-sales")
  const manifest = useCbotData("manifest")
  const [view, setView] = useState("chart")
  const [metric, setMetric] = useState("netSales")
  const chartRef = useRef(null)
  const rows = salesRows(sales.data, product)
  const snapshot = useMemo(() => compareSales(rows), [rows])

  if (sales.status !== "ready" || !snapshot) {
    return <DataState status={sales.status} empty={sales.status === "ready"} />
  }

  const chartMode = view === "chart"
  const entry = manifest.data?.sources?.exportSales
  const productName = t(PRODUCT_LABEL_KEY[product])
  const columns = salesColumns(snapshot, t)
  const groups = salesGroups(snapshot, t)
  const metricName = t(METRIC_KEY[metric])
  const pngTitle = t("cbot.exportSales.cardTitle", { product: productName, my: myLabel(snapshot.my), week: snapshot.week })

  return (
    <>
      <CommitmentSplit snapshot={snapshot} />
      <Card
        title={chartMode ? <Term id={METRIC_TERM[metric]}>{metricName}</Term> : t("cbot.exportSales.title.table")}
        subtitle={
          <>
            {productName} · <Term id="salesMy">{t("cbot.exportSales.myName", { my: myLabel(snapshot.my) })}</Term> ·{" "}
            {t("cbot.exportSales.weekLabel", { w: snapshot.week })}
          </>
        }
        actions={
          <>
            <ViewToggle value={view} onChange={setView} />
            <ExportPngButton
              kind={chartMode ? "chart" : "table"}
              containerRef={chartRef}
              table={salesPngTable(columns, groups)}
              legend={weekChartLines(snapshot.my, t("cbot.exportSales.col.avg5"))}
              title={pngTitle}
              subtitle={chartMode ? `${metricName} · ${t("cbot.exportSales.chart.subtitle")}` : salesDateLine(snapshot, t)}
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
            ]}
            more={[t("cbot.exportSales.unit"), chartMode ? t("cbot.exportSales.chart.axisNote") : null]}
          />
        }
      >
        {entry?.status === "error" ? <Note tone="warn">{t("cbot.exportSales.stale")}</Note> : null}
        {chartMode ? (
          <SalesChart rows={rows} my={snapshot.my} metric={metric} onMetric={setMetric} chartRef={chartRef} title={`${metricName} · ${pngTitle}`} />
        ) : (
          <SalesTable columns={columns} groups={groups} />
        )}
      </Card>
      <CountryNote countries={sales.data.countries} />
    </>
  )
}
