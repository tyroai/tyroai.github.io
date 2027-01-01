import { useMemo, useRef, useState } from "react"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { Card, ChartBox, Controls, Field, Legend, Note, Segmented } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { CardFooter } from "./CardFooter"
import { CompareStrip } from "./CompareStrip"
import { ConditionBars } from "./ConditionBars"
import { ContextLine } from "./ContextLine"
import { DataTable } from "./DataTable"
import { HistoryStrip } from "./HistoryStrip"
import { SeasonChart } from "./SeasonChart"
import { SeriesSelect } from "./SeriesSelect"
import { SOURCE_NAME, buildSeason, cropYearOfSeries, PRODUCT_CROPS, reportTable, snapshotOf } from "./cropData"
import { conditionLegend, seasonLegend } from "./lineTokens"
import { seasonBreakNote } from "./notes"
import { conditionAt, sameWeekStats } from "./season"
import { compareItems, conditionTable, pngSource, pngTable, seasonTable } from "./tables"
import { useDataAge } from "./useCropData"

const withoutAverage = (table) => ({
  columns: table.columns.slice(0, 3),
  rows: table.rows.map((r) => ({ ...r, cells: r.cells.slice(0, 3) })).filter((r) => r.cells.slice(1).some((c) => c !== "—")),
})
const withoutAverageKey = (legend) => ({ ...legend, png: legend.png.slice(0, 2), keys: legend.keys.slice(0, 2) })

export function ConditionCard({ data, items, product, fetchedAt, selected, onSelect, fmt }) {
  const { t } = fmt
  const [mode, setMode] = useState("dist")
  const [view, setView] = useState("table")
  const chartRef = useRef(null)
  const age = useDataAge(data.period)

  const withCrop = PRODUCT_CROPS[product].length > 1
  const year = cropYearOfSeries(selected)
  const snap = snapshotOf(selected.last)
  const dist = conditionAt(selected.series)
  const stats = useMemo(() => sameWeekStats(selected.series, selected.crop, selected.last.period), [selected])
  const season = useMemo(() => buildSeason(selected.series, year, selected.crop), [selected, year])
  const table = reportTable(data, selected.key)
  const title = `${fmt.title(product, selected, withCrop)} · ${fmt.cropYear(year)}`

  const built = mode === "dist" ? conditionTable(dist, snap, fmt) : withoutAverage(seasonTable(season, year, fmt))
  const legend = mode === "dist" ? conditionLegend(t) : withoutAverageKey(seasonLegend(year, fmt))
  const png = {
    title,
    subtitle: t("cbot.cropProgress.png.subtitle", { week: fmt.week(snap.period, snap.released) }),
    name: `cropcondition-${selected.key}-${mode}-${view}`,
    table: pngTable(built),
  }

  const notes = [
    seasonBreakNote(age, data.releasedAt, t),
    !selected.inLatest ? t("cbot.cropProgress.note.notInLatest", { date: formatDate(selected.last.period) }) : null,
  ]
  const more = [
    t("cbot.cropProgress.condition.unit"),
    t("cbot.cropProgress.note.avgCalc"),
    table?.coverage ? t("cbot.cropProgress.coverage", { n: table.coverage.states, share: table.coverage.share, year: table.coverage.year }) : null,
    t("cbot.cropProgress.hist.note"),
    t("cbot.cropProgress.note.usOnly"),
  ]

  return (
    <Card
      title={t("cbot.cropProgress.condition.title")}
      subtitle={<ContextLine product={product} selected={selected} withCrop={withCrop} fmt={fmt} />}
      actions={
        <>
          <ViewToggle value={view} onChange={setView} />
          {view === "chart" ? (
            <ExportPngButton kind="chart" containerRef={chartRef} legend={legend.png} source={SOURCE_NAME} {...png} />
          ) : (
            <ExportPngButton kind="table" source={pngSource(built, SOURCE_NAME, t)} {...png} />
          )}
        </>
      }
      footer={<CardFooter data={data} fetchedAt={fetchedAt} week={selected.last} notes={notes} more={more} />}
    >
      <Controls>
        {items.length > 1 ? (
          <Field label={t("cbot.cropProgress.condition.crop")}>
            <SeriesSelect items={items} value={selected.key} onChange={onSelect} withCrop={withCrop} label={t("cbot.cropProgress.condition.crop")} />
          </Field>
        ) : null}
        <Field label={t("cbot.cropProgress.condition.mode")}>
          <Segmented
            value={mode}
            onChange={setMode}
            label={t("cbot.cropProgress.condition.mode")}
            options={[
              { value: "dist", label: t("cbot.cropProgress.condition.mode.dist") },
              { value: "weekly", label: t("cbot.cropProgress.condition.mode.weekly") },
            ]}
          />
        </Field>
      </Controls>
      {mode === "dist" && !dist.now ? <Note>{t("cbot.cropProgress.condition.noDist")}</Note> : null}
      {view === "table" ? (
        <DataTable table={built} />
      ) : (
        <>
          <Legend items={legend.keys} />
          <ChartBox holderRef={chartRef} height={mode === "dist" ? "auto" : undefined} className={mode === "dist" ? "cbot-crop-barbox" : undefined}>
            {mode === "dist" ? (
              <ConditionBars dist={dist} fmt={fmt} label={t("cbot.cropProgress.condition.chartLabel", { name: title })} />
            ) : (
              <SeasonChart rows={season} names={legend.names} fmt={fmt} label={t("cbot.cropProgress.chart.label", { name: title })} />
            )}
          </ChartBox>
        </>
      )}
      <CompareStrip
        items={compareItems(snap, { condition: true, cropYear: year, avg5: stats.avg5 ?? null }, fmt)}
        label={t("cbot.cropProgress.cmp.label", { name: title })}
      />
      <HistoryStrip stats={stats} value={snap.value} fmt={fmt} label={t("cbot.cropProgress.hist.label", { name: title })} />
    </Card>
  )
}
