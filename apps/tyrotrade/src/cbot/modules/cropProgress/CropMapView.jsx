import { useMemo, useRef, useState } from "react"
import { DataState } from "@/cbot/components/DataState"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Card, ChartBox, Field, Rich, Term } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { CardFooter } from "./CardFooter"
import { CompareStrip } from "./CompareStrip"
import { ContextLine } from "./ContextLine"
import { SeriesSelect } from "./SeriesSelect"
import { StateSection } from "./StateSection"
import { UsMap } from "./UsMap"
import { SOURCE_NAME, listSeries, PRODUCT_CROPS, pickDefault, reportTable, snapshotOf, stateRow } from "./cropData"
import { compareItems } from "./tables"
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

function MapBody({ data, items, product, fetchedAt }) {
  const fmt = useFmt()
  const { t } = fmt
  const [picked, setPicked] = useState(null)
  const [active, setActive] = useState(null)
  const mapRef = useRef(null)

  const key = items.some((s) => s.key === picked) ? picked : pickDefault(items)
  const selected = items.find((s) => s.key === key)
  const table = reportTable(data, key)
  const withCrop = PRODUCT_CROPS[product].length > 1
  const condition = selected.stage === "condition"
  const snap = snapshotOf(selected.last)
  const rawActive = table.states.find((r) => r[0] === active)
  const activeRow = rawActive ? stateRow(rawActive) : null

  const title = fmt.title(product, selected, withCrop)
  const dateText = formatDate(table.period)
  // Haritanın rengi neyi ölçer: Kondisyon'da "İyi + Mükemmel" payı, diğer aşamalarda ilerleme.
  const measure = condition
    ? { term: "cropGoodExcellent", label: t("cbot.cropProgress.row.goodExcellent") }
    : { term: "cropShare", label: t("cbot.cropProgress.row.progress") }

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
              <Term key="measure" id={measure.term}>
                {measure.label}
              </Term>,
            ]}
          />
        }
        actions={
          <>
            <Field label={t("cbot.cropProgress.stage.pick")}>
              <SeriesSelect items={items} value={key} onChange={setPicked} withCrop={withCrop} label={t("cbot.cropProgress.stage.pick")} />
            </Field>
            <ExportPngButton
              kind="chart"
              containerRef={mapRef}
              title={title}
              subtitle={t("cbot.cropProgress.png.subtitleMap", { date: dateText })}
              source={SOURCE_NAME}
              name={`cropprogress-map-${key}`}
            />
          </>
        }
        footer={<CardFooter data={data} fetchedAt={fetchedAt} />}
      >
        <CompareStrip items={compareItems(snap, condition, fmt)} label={t("cbot.cropProgress.cmp.label", { name: title })} />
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
          />
        </ChartBox>
      </Card>
      <StateSection
        table={table}
        selected={selected}
        fmt={fmt}
        pngTitle={`${title} · ${t("cbot.cropProgress.states.title")}`}
        pngName={`cropprogress-map-states-${key}`}
        active={active}
        onActive={setActive}
      />
    </div>
  )
}

/** ABD harita görünümü: yalnız SON raporda eyalet tablosu olan aşamalar listelenir. */
export function CropMapView({ product }) {
  const { status, data, fetchedAt } = useCropData()
  const items = useMemo(() => (data ? listSeries(data, product).filter((s) => s.inLatest) : []), [data, product])
  if (status !== "ready") return <DataState status={status} />
  if (!items.length) return <DataState status="ready" empty emptyKey="cbot.cropProgress.map.none" />
  return <MapBody key={product} data={data} items={items} product={product} fetchedAt={fetchedAt} />
}
