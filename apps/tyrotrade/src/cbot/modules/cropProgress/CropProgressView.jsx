import { useMemo, useRef, useState } from "react"
import { DataState } from "@/cbot/components/DataState"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { Card, ChartBox, Controls, Field, Legend, Note } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { CardFooter } from "./CardFooter"
import { CompareStrip } from "./CompareStrip"
import { ContextLine } from "./ContextLine"
import { DataTable } from "./DataTable"
import { SeasonChart } from "./SeasonChart"
import { SeriesSelect } from "./SeriesSelect"
import { StateSection } from "./StateSection"
import { SOURCE_NAME, buildSeason, listSeries, PRODUCT_CROPS, pickDefault, reportTable, snapshotOf, yearOf } from "./cropData"
import { LINE_COLORS, LINE_KINDS, LINE_VARS } from "./lineTokens"
import { gapNote } from "./notes"
import { compareItems, pngSource, pngTable, seasonTable } from "./tables"
import { useCropData, useDataAge } from "./useCropData"
import { useFmt } from "./useFmt"
import "./cropProgress.css"

// Raporlar sezon boyunca haftalıktır; bu kadar gün yeni rapor yoksa sezon arası notu çıkar.
const BREAK_DAYS = 10

function NationalBody({ data, items, product, fetchedAt }) {
  const fmt = useFmt()
  const { t } = fmt
  const [picked, setPicked] = useState(null)
  const [view, setView] = useState("chart")
  const chartRef = useRef(null)
  const age = useDataAge(data.period)

  const key = items.some((s) => s.key === picked) ? picked : pickDefault(items)
  const selected = items.find((s) => s.key === key)
  const withCrop = PRODUCT_CROPS[product].length > 1
  const condition = selected.stage === "condition"
  const year = yearOf(selected.last.period)
  const season = useMemo(() => buildSeason(selected.series, year), [selected, year])
  const table = reportTable(data, key)
  const snap = snapshotOf(selected.last)
  const lastDate = formatDate(selected.last.period)

  const names = {
    thisYear: String(year),
    lastYear: String(year - 1),
    average: t("cbot.cropProgress.legend.average", { from: year - 5, to: year - 1 }),
  }
  // PNG anahtarı CSS değişken adı ister; ekrandaki gösterge aynı renklerin token'ıyla çizilir.
  const legend = [names.thisYear, names.lastYear, names.average].map((label, i) => ({ label, cssVar: LINE_VARS[i] }))
  const keys = legend.map((l, i) => ({ label: l.label, color: LINE_COLORS[i], kind: LINE_KINDS[i] }))
  const weekly = seasonTable(season, year, fmt)
  const title = fmt.title(product, selected, withCrop)

  // Altlıkta görünür: sezon arası ve geçen yıl boşluğu (grafiğin neden kesik olduğunu söyler). Kapsam açılırda.
  const notes = [
    age != null && age > BREAK_DAYS ? t("cbot.cropProgress.note.seasonBreak", { date: formatDate(data.releasedAt) }) : null,
    gapNote(season, year, t),
  ]
  const more = [
    table?.coverage
      ? t("cbot.cropProgress.coverage", { n: table.coverage.states, share: table.coverage.share, year: table.coverage.year })
      : null,
  ]

  const png = {
    title,
    subtitle: t("cbot.cropProgress.png.subtitle", { date: lastDate }),
    source: SOURCE_NAME,
    name: `cropprogress-${key}-${view}`,
  }

  return (
    <>
      <Card
        title={t("cbot.cropProgress.national.title")}
        subtitle={<ContextLine product={product} selected={selected} withCrop={withCrop} fmt={fmt} />}
        actions={
          <>
            <ViewToggle value={view} onChange={setView} />
            {view === "chart" ? (
              <ExportPngButton kind="chart" containerRef={chartRef} legend={legend} {...png} />
            ) : (
              <ExportPngButton kind="table" table={pngTable(weekly)} {...png} source={pngSource(weekly, SOURCE_NAME, t)} />
            )}
          </>
        }
        footer={<CardFooter data={data} fetchedAt={fetchedAt} notes={notes} more={more} />}
      >
        <Controls>
          <Field label={t("cbot.cropProgress.stage.pick")}>
            <SeriesSelect items={items} value={key} onChange={setPicked} withCrop={withCrop} label={t("cbot.cropProgress.stage.pick")} />
          </Field>
        </Controls>
        {!selected.inLatest ? <Note>{t("cbot.cropProgress.note.notInLatest", { date: lastDate })}</Note> : null}
        {view === "chart" ? (
          <>
            <Legend items={keys} />
            <ChartBox holderRef={chartRef}>
              <SeasonChart rows={season} names={names} fmt={fmt} label={t("cbot.cropProgress.chart.label", { name: title })} />
            </ChartBox>
          </>
        ) : (
          <DataTable table={weekly} />
        )}
        <CompareStrip items={compareItems(snap, condition, fmt)} label={t("cbot.cropProgress.cmp.label", { name: title })} />
      </Card>
      <StateSection
        table={table}
        selected={selected}
        fmt={fmt}
        pngTitle={`${fmt.series(selected, true)} · ${t("cbot.cropProgress.states.title")}`}
        pngName={`cropprogress-states-${selected.key}`}
      />
    </>
  )
}

/**
 * Ulusal görünüm (ürün sayfası): aşama seçici, mevsim grafiği (ya da haftalık tablo), bu hafta/geçen
 * hafta/geçen yıl/5 yıl karşılaştırması; eyalet tablosu altta kapalı bir açılır bölümdür.
 */
export function CropProgressView({ product }) {
  const { status, data, fetchedAt } = useCropData()
  const items = useMemo(() => (data ? listSeries(data, product) : []), [data, product])
  if (status !== "ready") return <DataState status={status} />
  if (!items.length) return <DataState status="ready" empty />
  return <NationalBody key={product} data={data} items={items} product={product} fetchedAt={fetchedAt} />
}
