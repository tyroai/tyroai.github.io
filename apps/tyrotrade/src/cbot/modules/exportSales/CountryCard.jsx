import { useMemo, useRef, useState } from "react"
import Database01Icon from "@hugeicons/core-free-icons/Database01Icon"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Freshness } from "@/cbot/components/Freshness"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { Card, CardFoot, Controls, EmptyState, Field, Note, Skeleton, Term } from "@/cbot/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { DestBars } from "../exportInspections/DestBars"
import { COUNTRY_METRICS, countryLayout, countrySnapshot, countryWeeks, pickCodes } from "./countryLogic"
import { CountryPicker } from "./CountryPicker"
import { CountryTable } from "./CountryTable"
import { BAR_LIMIT, countryBars, countryColumns, countrySheet, countryTableRows } from "./countryTableModel"
import { averageLine, seriesLine } from "./format"
import { myLabel } from "./numeric"
import { METRIC_KEY, METRIC_TERM } from "./salesTableModel"
import { SeasonField, SeasonLegend } from "./SeasonControls"
import { seasonsOf } from "./seasons"
import { useCountryDoc } from "./useCountryDoc"

const K = "cbot.exportSales.countries"

function PickField({ label, value, onChange, options }) {
  return (
    <Field label={label}>
      <Select value={String(value)} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={String(o.value)}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

function CountryGap({ status, archive, t }) {
  if (status === "loading" || archive === "loading") return <Skeleton height="16rem" />
  const failed = status === "error" || archive === "error"
  return <EmptyState icon={Database01Icon} title={t(failed ? `${K}.failed` : `${K}.empty`)}>{failed ? t(`${K}.failedBody`) : null}</EmptyState>
}

export function CountryCard({ rows, product, productName }) {
  const { t } = useLocale()
  const [view, setView] = useState("chart")
  const [metric, setMetric] = useState("commitments")
  const [season, setSeason] = useState(null)
  const [weekPick, setWeekPick] = useState(null)
  const [pick, setPick] = useState("top")
  const [hidden, setHidden] = useState(() => new Set(["avg5"]))
  const chartRef = useRef(null)
  const seasons = useMemo(() => seasonsOf(rows), [rows])
  const my = seasons.includes(season) ? season : seasons[0]
  const { status, doc, archive } = useCountryDoc(product, my)
  const weeks = useMemo(() => countryWeeks(doc, my), [doc, my])
  const now = countryWeeks(doc, seasons[0])[0]
  const week = weeks.includes(weekPick) ? weekPick : weeks.includes(now) ? now : weeks[0]
  const snapshot = useMemo(() => (week ? countrySnapshot(doc, { my, week, metric }) : null), [doc, my, week, metric])
  const dates = useMemo(() => new Map(rows.filter((r) => r[1] === my).map((r) => [r[2], r[0]])), [rows, my])
  const metricName = t(METRIC_KEY[metric])
  const title = t(`${K}.title`)

  const controls = (
    <Controls>
      <PickField label={t("cbot.exportSales.chart.metric")} value={metric} onChange={setMetric} options={COUNTRY_METRICS.map((m) => ({ value: m, label: t(METRIC_KEY[m]) }))} />
      <SeasonField seasons={seasons} value={my} onChange={setSeason} />
      {week ? (
        <PickField
          label={t("cbot.exportSales.col.week")}
          value={week}
          onChange={(v) => setWeekPick(Number(v))}
          options={weeks.map((w) => ({ value: w, label: `${w} · ${formatDate(dates.get(w))}` }))}
        />
      ) : null}
      {snapshot ? <CountryPicker rows={snapshot.rows} value={pick} shown={pickCodes(snapshot, pick)} onChange={setPick} /> : null}
    </Controls>
  )

  if (!snapshot) {
    return (
      <Card title={title} subtitle={productName}>
        {status === "error" ? null : controls}
        <CountryGap status={status} archive={archive} t={t} />
      </Card>
    )
  }

  const chartMode = view === "chart"
  const codes = pickCodes(snapshot, pick)
  const columns = countryColumns(t, my)
  const tableRows = countryTableRows(snapshot, countryLayout(snapshot, codes), t)
  const lines = [
    { key: "current", label: myLabel(my), ...seriesLine(0), kind: "box", fixed: true },
    { key: "lastYear", label: `${myLabel(my - 1)} · ${t("cbot.exportSales.season.lastYear")}`, ...seriesLine(1), kind: "box" },
    { key: "avg5", label: t("cbot.exportSales.col.avg5"), ...averageLine, kind: "box" },
  ]
  const visible = lines.filter((l) => l.fixed || !hidden.has(l.key))
  const bars = countryBars(snapshot, codes, pick instanceof Set ? null : t(`${K}.unknown`))
  const period = t(`${K}.period`, { my: myLabel(my), week, date: formatDate(dates.get(week)) })
  const unit = chartMode ? "MMT" : "MT"
  const toggle = (key) =>
    setHidden((prev) => {
      const next = new Set(prev)
      if (!next.delete(key)) next.add(key)
      return next
    })
  const behind = my === seasons[0] && dates.size && now < Math.max(...dates.keys())

  return (
    <Card
      title={title}
      subtitle={
        <>
          {productName} · <Term id={METRIC_TERM[metric]}>{metricName}</Term> · {period} · {unit}
        </>
      }
      actions={
        <>
          <ViewToggle value={view} onChange={setView} />
          <ExportPngButton
            kind={chartMode ? "chart" : "table"}
            containerRef={chartRef}
            table={{ ...countrySheet(columns, tableRows), subtitle: `${period} · MT` }}
            legend={visible}
            title={t(`${K}.pngTitle`, { product: productName, metric: metricName })}
            subtitle={`${period} · ${unit}`}
            source={t("cbot.exportSales.source")}
            name={`export-sales-${product}-countries-${metric}-${view}`}
          />
        </>
      }
      footer={
        <CardFoot
          meta={<Freshness period={dates.get(week)} fetchedAt={doc.fetchedAt} />}
          notes={[
            behind ? t(`${K}.behind`) : null,
            chartMode && codes.size > BAR_LIMIT ? t(`${K}.chartNote`, { n: BAR_LIMIT }) : null,
            snapshot.total.avg5 === null ? t(archive === "loading" ? `${K}.archiveLoading` : `${K}.noAvg`) : null,
          ]}
          more={[t(`${K}.unknownNote`), t(`${K}.regionNote`), t(`${K}.sumNote`)]}
        />
      }
    >
      {archive === "error" ? <Note tone="warn">{t(`${K}.archiveError`)}</Note> : null}
      {controls}
      {chartMode ? (
        <DestBars data={bars} lines={visible} chartRef={chartRef} title={`${title} · ${productName} · ${metricName} · ${period}`} legend={<SeasonLegend lines={lines} hidden={hidden} onToggle={toggle} />} />
      ) : (
        <CountryTable columns={columns} rows={tableRows} caption={title} />
      )}
    </Card>
  )
}
