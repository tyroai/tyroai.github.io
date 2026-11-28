import { useMemo, useRef, useState } from "react"
import { DataState } from "@/cbot/components/DataState"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { useCbotData } from "@/cbot/data/useCbotData"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { Card, Note, Term } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { CotChart } from "./CotChart"
import { CotControls } from "./CotControls"
import { CotFooter } from "./CotFooter"
import { GroupBreakdown } from "./GroupBreakdown"
import { CotTable } from "./CotTable"
import { contractParts } from "./contractName"
import { chartKey, chartSummary } from "./chartModel"
import { DEFAULT_BASIS, DEFAULT_RANGE, buildSnapshot, chartRows, contractsFor, releasedFor, seriesFor } from "./logic"
import { buildTable, pngTable } from "./tableModel"
import { BASIS_TERM, COLUMN_TERM } from "./terms"
import { useCotFormat } from "./useCotFormat"

// Dashboard görünümle aynı girişten alır; fast refresh yalnız bu satırda gevşer.
// eslint-disable-next-line react-refresh/only-export-components
export { useCotHeadline } from "./useCotHeadline"

const SOURCE = "CFTC · Disaggregated COT"

/**
 * COT pozisyon görünümü (varsayılan grafik): sözleşme + rapor tabanı seçilir; grafik dört yatırımcı
 * grubunun net pozisyonunu zaman içinde, tablo son haftayı karşılaştırmalı gösterir.
 */
export function CotView({ product }) {
  const { t } = useLocale()
  const fmt = useCotFormat()
  const cot = useCbotData("cot")
  const manifest = useCbotData("manifest")
  const [view, setView] = useState("chart")
  const [basis, setBasis] = useState(DEFAULT_BASIS)
  const [range, setRange] = useState(DEFAULT_RANGE)
  const [picked, setPicked] = useState(null)
  const holderRef = useRef(null)

  const contracts = useMemo(() => contractsFor(cot.data, product), [cot.data, product])
  const contract = contracts.find((c) => c.code === picked) ?? contracts[0]
  const series = contract ? seriesFor(cot.data, basis, contract.code) : null
  const snapshot = useMemo(() => buildSnapshot(series), [series])
  const rows = useMemo(() => chartRows(series, range), [series, range])

  if (cot.status !== "ready" || !snapshot) {
    return <DataState status={cot.status} empty emptyKey="cbot.cot.empty" />
  }

  const productName = t(PRODUCT_LABEL_KEY[product])
  const contractName = contracts.length > 1 ? t(`cbot.cot.contract.${contract.code}`) : null
  const scope = [productName, contractName].filter(Boolean).join(" · ")
  const basisName = t(`cbot.cot.basis.${basis}`)
  const model = buildTable(snapshot, fmt, t)
  const legend = chartKey(t)
  const chartMode = view === "chart"
  const meta = manifest.data?.sources?.cot
  const { variant, exchange } = contractParts(contract.name)
  const chartTitle = t("cbot.cot.chartTitle")
  const netName = t("cbot.cot.netName")

  return (
    <>
      <GroupBreakdown snapshot={snapshot} fmt={fmt} />
      <Card
        title={
          chartMode ? (
            <>
              {chartTitle} (<Term id={COLUMN_TERM.net}>{netName}</Term>)
            </>
          ) : (
            t("cbot.cot.tableTitle")
          )
        }
        subtitle={
          <>
            {[productName, variant, exchange].filter(Boolean).join(" · ")} · <Term id={BASIS_TERM[basis]}>{basisName}</Term>
          </>
        }
        actions={
          <>
            <ViewToggle value={view} onChange={setView} />
            <ExportPngButton
              kind={chartMode ? "chart" : "table"}
              containerRef={holderRef}
              table={pngTable(model)}
              legend={legend}
              title={`${scope} · ${t("cbot.nav.cot")}`}
              subtitle={[basisName, chartMode ? t(`cbot.cot.range.${range}`) : null, formatDate(snapshot.period)]
                .filter(Boolean)
                .join(" · ")}
              source={`${SOURCE} · ${t("cbot.cot.pngOi", { value: fmt.int(snapshot.oi.value), unit: t("cbot.cot.unit") })}`}
              name={`cot-${product}-${contract.code}-${basis}-${view}`}
            />
          </>
        }
        footer={
          <CotFooter
            freshness={{ period: snapshot.period, releasedAt: releasedFor(cot.data, basis, series), fetchedAt: meta?.fetchedAt }}
            snapshot={snapshot}
            contract={contract}
            basis={basis}
            chartMode={chartMode}
          />
        }
      >
        <CotControls
          contracts={contracts}
          contract={contract.code}
          onContract={setPicked}
          basis={basis}
          onBasis={setBasis}
          range={range}
          onRange={setRange}
          showRange={chartMode}
        />
        {meta?.status === "error" ? (
          <Note tone="warn" role="alert">
            {t("cbot.cot.stale", { period: formatDate(snapshot.period) })}
          </Note>
        ) : null}
        {chartMode ? (
          <CotChart
            rows={rows}
            unit={t("cbot.cot.unit")}
            holderRef={holderRef}
            legend={legend}
            label={`${chartTitle} (${netName})`}
            summary={chartSummary(snapshot, range, fmt, t)}
          />
        ) : (
          <CotTable model={model} label={t("cbot.cot.tableTitle")} />
        )}
      </Card>
    </>
  )
}
