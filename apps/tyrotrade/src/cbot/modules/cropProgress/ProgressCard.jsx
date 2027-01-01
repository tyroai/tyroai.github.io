import { useMemo, useRef, useState } from "react"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { Card, ChartBox, Controls, Field, Legend, Note } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { CardFooter } from "./CardFooter"
import { CompareStrip } from "./CompareStrip"
import { ContextLine } from "./ContextLine"
import { DataTable } from "./DataTable"
import { HistoryStrip } from "./HistoryStrip"
import { SeasonChart } from "./SeasonChart"
import { SeriesSelect } from "./SeriesSelect"
import { SOURCE_NAME, buildSeason, cropYearOfSeries, PRODUCT_CROPS, reportTable, snapshotOf } from "./cropData"
import { seasonLegend } from "./lineTokens"
import { gapNote, seasonBreakNote } from "./notes"
import { sameWeekStats } from "./season"
import { compareItems, pngSource, pngTable, seasonTable } from "./tables"
import { useDataAge } from "./useCropData"

export function ProgressCard({ data, items, product, fetchedAt, selected, onSelect, fmt }) {
  const { t } = fmt
  const [view, setView] = useState("table")
  const chartRef = useRef(null)
  const age = useDataAge(data.period)

  const withCrop = PRODUCT_CROPS[product].length > 1
  const year = cropYearOfSeries(selected)
  const season = useMemo(() => buildSeason(selected.series, year, selected.crop), [selected, year])
  const stats = useMemo(() => sameWeekStats(selected.series, selected.crop, selected.last.period), [selected])
  const table = reportTable(data, selected.key)
  const snap = snapshotOf(selected.last)
  const legend = seasonLegend(year, fmt)
  const weekly = seasonTable(season, year, fmt)
  const title = fmt.title(product, selected, withCrop)

  const notes = [seasonBreakNote(age, data.releasedAt, t), gapNote(season, year, t)]
  const more = [
    t("cbot.cropProgress.note.unit"),
    table?.coverage ? t("cbot.cropProgress.coverage", { n: table.coverage.states, share: table.coverage.share, year: table.coverage.year }) : null,
    t("cbot.cropProgress.hist.note"),
    t("cbot.cropProgress.note.usOnly"),
  ]

  const png = {
    title: `${title} · ${fmt.cropYear(year)}`,
    subtitle: t("cbot.cropProgress.png.subtitle", { week: fmt.week(snap.period, snap.released) }),
    name: `cropprogress-${selected.key}-${view}`,
  }
  const excel = pngTable(weekly)

  return (
    <Card
      title={t("cbot.cropProgress.national.title")}
      subtitle={<ContextLine product={product} selected={selected} withCrop={withCrop} fmt={fmt} />}
      actions={
        <>
          <ViewToggle value={view} onChange={setView} />
          {view === "chart" ? (
            <ExportPngButton kind="chart" containerRef={chartRef} legend={legend.png} table={excel} source={SOURCE_NAME} {...png} />
          ) : (
            <ExportPngButton kind="table" table={excel} {...png} source={pngSource(weekly, SOURCE_NAME, t)} />
          )}
        </>
      }
      footer={<CardFooter data={data} fetchedAt={fetchedAt} week={selected.last} notes={notes} more={more} />}
    >
      <Controls>
        <Field label={t("cbot.cropProgress.stage.pick")}>
          <SeriesSelect items={items} value={selected.key} onChange={onSelect} withCrop={withCrop} label={t("cbot.cropProgress.stage.pick")} />
        </Field>
      </Controls>
      {!selected.inLatest ? <Note>{t("cbot.cropProgress.note.notInLatest", { date: formatDate(selected.last.period) })}</Note> : null}
      {view === "chart" ? (
        <>
          <Legend items={legend.keys} />
          <ChartBox holderRef={chartRef}>
            <SeasonChart rows={season} names={legend.names} fmt={fmt} label={t("cbot.cropProgress.chart.label", { name: title })} />
          </ChartBox>
        </>
      ) : (
        <DataTable table={weekly} />
      )}
      <CompareStrip items={compareItems(snap, { cropYear: year }, fmt)} label={t("cbot.cropProgress.cmp.label", { name: title })} />
      <HistoryStrip stats={stats} value={snap.value} fmt={fmt} label={t("cbot.cropProgress.hist.label", { name: title })} />
    </Card>
  )
}
