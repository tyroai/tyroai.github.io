import { useMemo, useRef, useState } from "react"
import { DataState } from "@/cbot/components/DataState"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Card, ChartBox, Field, Rich, Segmented, Term } from "@/cbot/ui"
import { CardFooter } from "./CardFooter"
import { CompareStrip } from "./CompareStrip"
import { ContextLine } from "./ContextLine"
import { SeriesSelect } from "./SeriesSelect"
import { StateSection } from "./StateSection"
import { UsMap } from "./UsMap"
import {
  SOURCE_NAME,
  conditionSeries,
  cropYearOfSeries,
  listSeries,
  PRODUCT_CROPS,
  pickDefault,
  progressSeries,
  reportTable,
  snapshotOf,
  stateRow,
} from "./cropData"
import { sameWeekStats } from "./season"
import { compareItems, pngTable, stateTable } from "./tables"
import { resolveKey, useCropSelection } from "./useCropSelection"
import { useCropData } from "./useCropData"
import { useFmt } from "./useFmt"
import "./cropProgress.css"

function hoverText(row, condition, fmt) {
  const { t, pct } = fmt
  const vars = {
    name: row.name,
    value: pct(row.value),
    previous: pct(row.previous),
    lastYear: pct(row.lastYear),
    average: pct(row.average),
  }
  return t(condition ? "cbot.cropProgress.map.infoCondition" : "cbot.cropProgress.map.info", vars)
}

function useMapSelection(items) {
  const sel = useCropSelection()
  const lists = { progress: progressSeries(items), condition: conditionSeries(items) }
  const available = Object.keys(lists).filter((m) => lists[m].length)
  const measure = available.includes(sel.measure) ? sel.measure : available[0]
  const pool = lists[measure]
  const wanted = measure === "condition" ? sel.cond : sel.stage
  const key = resolveKey(pool, wanted, pickDefault(pool))
  return {
    measure,
    available,
    pool,
    selected: pool.find((s) => s.key === key),
    setMeasure: sel.setMeasure,
    setKey: measure === "condition" ? sel.setCond : sel.setStage,
  }
}

function MapBody({ data, items, product, fetchedAt }) {
  const fmt = useFmt()
  const { t } = fmt
  const [active, setActive] = useState(null)
  const mapRef = useRef(null)
  const { measure, available, pool, selected, setMeasure, setKey } = useMapSelection(items)

  const table = reportTable(data, selected.key)
  const withCrop = PRODUCT_CROPS[product].length > 1
  const condition = measure === "condition"
  const snap = snapshotOf(selected.last)
  const year = cropYearOfSeries(selected)
  const stats = useMemo(() => sameWeekStats(selected.series, selected.crop, selected.last.period), [selected])
  const rawActive = table.states.find((r) => r[0] === active)
  const activeRow = rawActive ? stateRow(rawActive) : null

  const title = `${fmt.title(product, selected, withCrop)} · ${fmt.cropYear(year)}`
  const week = { period: table.period, released: data.releasedAt }
  const scale = condition
    ? { term: "cropGoodExcellent", label: t("cbot.cropProgress.row.goodExcellent") }
    : { term: "cropShare", label: t("cbot.cropProgress.row.progress") }
  const pickLabel = t(condition ? "cbot.cropProgress.condition.crop" : "cbot.cropProgress.stage.pick")

  return (
    <div className="cbot-crop-split">
      <Card
        title={t("cbot.cropProgress.map.title")}
        subtitle={
          <ContextLine
            product={product}
            selected={selected}
            withCrop={withCrop}
            fmt={fmt}
            extra={[
              <Term key="measure" id={scale.term}>
                {scale.label}
              </Term>,
            ]}
          />
        }
        actions={
          <>
            {available.length > 1 ? (
              <Segmented
                value={measure}
                onChange={setMeasure}
                label={t("cbot.cropProgress.map.measure")}
                options={available.map((m) => ({ value: m, label: t(`cbot.cropProgress.map.measure.${m}`) }))}
              />
            ) : null}
            {pool.length > 1 ? (
              <Field label={pickLabel}>
                <SeriesSelect items={pool} value={selected.key} onChange={setKey} withCrop={withCrop} label={pickLabel} />
              </Field>
            ) : null}
            <ExportPngButton
              kind="chart"
              containerRef={mapRef}
              table={pngTable(stateTable(table, fmt))}
              title={title}
              subtitle={t("cbot.cropProgress.png.subtitleMap", { week: fmt.week(week.period, week.released) })}
              source={SOURCE_NAME}
              name={`cropprogress-map-${selected.key}`}
            />
          </>
        }
        footer={<CardFooter data={data} fetchedAt={fetchedAt} week={week} notes={[t("cbot.cropProgress.note.usOnly")]} more={[t("cbot.cropProgress.note.unit")]} />}
      >
        <CompareStrip
          items={compareItems(snap, { condition, cropYear: year, avg5: stats.avg5 ?? null }, fmt)}
          label={t("cbot.cropProgress.cmp.label", { name: title })}
        />
        <p aria-live="polite" className="cbot-crop-readout t-callout">
          <span>
            <Rich>{activeRow ? hoverText(activeRow, condition, fmt) : t("cbot.cropProgress.map.hint")}</Rich>
          </span>
        </p>
        <ChartBox holderRef={mapRef} height="auto" className="cbot-crop-map">
          <UsMap
            table={table}
            fmt={fmt}
            active={active}
            onActive={setActive}
            label={t("cbot.cropProgress.map.label", { name: title })}
            caption={t(condition ? "cbot.cropProgress.map.caption.condition" : "cbot.cropProgress.map.caption.progress")}
            condition={condition}
          />
        </ChartBox>
      </Card>
      <StateSection
        table={table}
        released={data.releasedAt}
        selected={selected}
        fmt={fmt}
        pngTitle={`${title} · ${t("cbot.cropProgress.states.title")}`}
        pngName={`cropprogress-map-states-${selected.key}`}
        active={active}
        onActive={setActive}
      />
    </div>
  )
}

export function CropMapView({ product }) {
  const { status, data, fetchedAt } = useCropData()
  const items = useMemo(() => (data ? listSeries(data, product).filter((s) => s.inLatest) : []), [data, product])
  if (status !== "ready") return <DataState status={status} />
  if (!items.length) return <DataState status="ready" empty emptyKey="cbot.cropProgress.map.none" />
  return <MapBody key={product} data={data} items={items} product={product} fetchedAt={fetchedAt} />
}
