import { useEffect, useMemo, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import Database01Icon from "@hugeicons/core-free-icons/Database01Icon"
import { CbotCard } from "@/cbot/components/CbotCard"
import { DataState } from "@/cbot/components/DataState"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { useCbotData } from "@/cbot/data/useCbotData"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { plainText, termed } from "@/cbot/lib/termText"
import { EmptyState, TermText } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { ReleaseSource } from "./ReleaseSource"
import { SeasonStats } from "./SeasonStats"
import { SupplySplit } from "./SupplySplit"
import { WasdeChart } from "./WasdeChart"
import { WasdeControls } from "./WasdeControls"
import { WasdeFooter } from "./WasdeFooter"
import { WasdeTable } from "./WasdeTable"
import { WorldSheet } from "./WorldSheet"
import { chartTable } from "./chartTable"
import { balanceRows, revisionSeries, yearSeries } from "./compare"
import { useWasdeFormat } from "./format"
import { entriesOf, groupsFor, indexFile, periodsAt } from "./model"
import { useWithArchive } from "./archive"
import { releaseIndex, releaseOptions, releasesUpTo } from "./releases"
import { seasonStats } from "./seasonStatsModel"
import { buildTable, pngTable } from "./tableModel"
import { METRIC_TERM } from "./terms"
import "./wasde.css"

const DEFAULT_METRIC = "ending"
const SHORT = { years: 5, revisions: 6 }

function chartRows(mode, entry, releases, period) {
  if (mode === "years") {
    return yearSeries(entry, releases).map((p) => ({ label: p.period, value: p.value, flag: p.flag, proj: p.flag === "Proj." }))
  }
  return revisionSeries(entry, releases, period).map((p) => ({ label: p.date, value: p.value }))
}

export function WasdeView({ product }) {
  const { t } = useLocale()
  const fmt = useWasdeFormat()
  const wasde = useCbotData("wasde")
  const manifest = useCbotData("manifest")
  const [view, setView] = useState("table")
  const [mode, setMode] = useState("years")
  const [pick, setPick] = useState({ region: null, year: null, metric: null, release: null })
  const [range, setRange] = useState("all")
  const holderRef = useRef(null)
  const cardRef = useRef(null)
  const loc = useLocation()
  const linked = new URLSearchParams(loc.search).get("metric")

  const file = useWithArchive(wasde.data)
  const index = useMemo(() => (file ? indexFile(file) : null), [file])
  const groups = useMemo(() => (index ? groupsFor(index, product) : []), [index, product])
  const group = groups.find((g) => g.id === pick.region) ?? groups[0]
  const entries = useMemo(() => (group ? entriesOf(group, product) : []), [group, product])
  const i = index ? releaseIndex(index.releases, pick.release) : -1
  const years = useMemo(() => periodsAt(entries, i), [entries, i])
  const period = years.includes(pick.year) ? pick.year : years.at(-1)

  const handled = useRef(null)
  useEffect(() => {
    if (!linked || entries.length === 0) return
    const token = `${loc.key}|${linked}`
    const target = entries.find((e) => e.id === linked)
    if (!target || handled.current === token) return
    handled.current = token
    setView("chart")
    setPick((p) => ({ ...p, metric: target.key }))
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [loc.key, linked, entries])

  if (wasde.status !== "ready" || !index || !group || !period) {
    return <DataState status={wasde.status} empty emptyKey="cbot.wasde.empty" />
  }

  const chartMode = view === "chart"
  const entry = entries.find((e) => e.key === pick.metric) ?? entries.find((e) => e.id === DEFAULT_METRIC) ?? entries[0]
  const stu = entries.find((e) => e.id === "stu")
  const metricName = fmt.metric(entry.label, entry.name)
  const unit = fmt.unit(entry.unit)
  const latest = index.releases[i]
  const upTo = releasesUpTo(index.releases, i)
  const regionName = fmt.group(group)
  const productName = t(PRODUCT_LABEL_KEY[product])
  const releaseTitle = t("cbot.wasde.release.title", { month: fmt.monthLong(latest.date) })
  const releaseChoices = releaseOptions(index.releases, (r) => t("cbot.wasde.release.option", { month: fmt.monthLong(r.date), number: r.number }))
  const onRelease = (release) => setPick((p) => ({ ...p, release }))
  const freshness = {
    period: wasde.data.period,
    releasedAt: wasde.data.releasedAt,
    fetchedAt: manifest.data?.sources?.wasde?.fetchedAt,
  }

  const model = buildTable({ rows: balanceRows(entries, { period, i }), releases: index.releases, i, period, t, fmt })
  const all = chartMode ? chartRows(mode, entry, upTo, period) : []
  const stats = chartMode && mode === "years" ? seasonStats(all.map((d) => ({ period: d.label, value: d.value, flag: d.flag }))) : null
  const canRange = all.length > SHORT[mode]
  const data = canRange && range === "short" ? all.slice(-SHORT[mode]) : all
  const table = chartMode
    ? chartTable({
        mode,
        data,
        stats,
        fmt,
        decimals: entry.decimals,
        labels: {
          season: t("cbot.wasde.col.season"),
          release: t("cbot.wasde.col.release"),
          status: t("cbot.wasde.col.status"),
          value: t("cbot.wasde.col.valueUnit", { metric: metricName, unit }),
          flag: fmt.flag,
          stat: (key, s) =>
            s.period
              ? t("cbot.wasde.stats.excelPoint", { name: t(`cbot.wasde.stats.${key}`), period: s.period, n: s.n })
              : t("cbot.wasde.stats.excel", { name: t(`cbot.wasde.stats.${key}`), from: s.from, to: s.to, n: s.n }),
        },
      })
    : pngTable(model)
  const showYear = !chartMode || mode === "revisions"
  const legend =
    mode === "years"
      ? [
          { label: t("cbot.wasde.legend.actual"), cssVar: "--series-1" },
          { label: t("cbot.wasde.flag.proj"), cssVar: "--series-2" },
        ]
      : [{ label: period, cssVar: "--series-2" }]
  const descriptor = mode === "years" ? t("cbot.wasde.chart.years") : t("cbot.wasde.chart.revisions", { year: period })
  const titleMarkup = `${termed(metricName, METRIC_TERM[entry.id])}: ${descriptor}`
  const chartTitle = plainText(titleMarkup)

  return (
    <>
      <SupplySplit entries={entries} period={period} i={i} fmt={fmt} region={regionName} world={group.region === "World"} />
      <div ref={cardRef} className="cbot-scroll-anchor">
        <CbotCard
          title={chartMode ? <TermText>{titleMarkup}</TermText> : t("cbot.wasde.card")}
          subtitle={[productName, regionName, chartMode ? unit : period, releaseTitle].join(" · ")}
          actions={
            <>
              <ViewToggle value={view} onChange={setView} />
              <ExportPngButton
                kind={chartMode ? "chart" : "table"}
                containerRef={holderRef}
                table={table}
                legend={legend}
                title={`${productName} · ${chartMode ? metricName : t("cbot.wasde.card")}`}
                subtitle={[regionName, chartMode ? unit : null, chartMode ? chartTitle : period, releaseTitle].filter(Boolean).join(" · ")}
                source={t("cbot.wasde.png.source", { number: latest.number, date: formatDate(latest.date) })}
                name={`wasde-${product}-${group.region}-${chartMode ? `${entry.key}-${mode}` : period}-${latest.date}-${view}`}
              />
            </>
          }
          footer={
            <WasdeFooter
              freshness={freshness}
              source={<ReleaseSource releases={index.releases} i={i} fmt={fmt} />}
              chartMode={chartMode}
              mode={mode}
              stuFormula={stu?.formula}
            />
          }
        >
          <WasdeControls
            regions={groups.map((g) => [g.id, fmt.group(g)])}
            region={group.id}
            onRegion={(region) => setPick((p) => ({ ...p, region }))}
            releases={releaseChoices}
            release={latest.date}
            onRelease={onRelease}
            years={years.map((y) => [y, y])}
            year={showYear ? period : null}
            onYear={(year) => setPick((p) => ({ ...p, year }))}
            metrics={chartMode ? entries.map((e) => [e.key, fmt.metric(e.label, e.name)]) : null}
            metric={entry.key}
            onMetric={(metric) => setPick((p) => ({ ...p, metric }))}
            mode={chartMode ? mode : null}
            onMode={setMode}
            range={chartMode && canRange ? range : null}
            onRange={setRange}
            rangeCount={SHORT[mode]}
          />
          {chartMode ? (
            data.length > 0 ? (
              <>
                <WasdeChart
                  mode={mode}
                  data={data}
                  unit={unit}
                  unitShort={fmt.unitShort(entry.unit)}
                  decimals={entry.decimals}
                  holderRef={holderRef}
                  legend={legend}
                  title={`${chartTitle} (${unit})`}
                  name={metricName}
                />
                <SeasonStats stats={stats} fmt={fmt} decimals={entry.decimals} unit={unit} flag={stats ? fmt.flag(stats.current.flag) : null} />
              </>
            ) : (
              <EmptyState icon={Database01Icon}>{t("cbot.wasde.empty")}</EmptyState>
            )
          ) : (
            <WasdeTable model={model} />
          )}
        </CbotCard>
      </div>
      <WorldSheet
        index={index}
        product={product}
        i={i}
        releases={releaseChoices}
        release={latest.date}
        onRelease={onRelease}
        freshness={freshness}
      />
    </>
  )
}
