import { useMemo, useRef, useState } from "react"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Freshness } from "@/cbot/components/Freshness"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { Card, CardFoot, ChartBox, EmptyState, Legend, Note, TermText } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"
import { CalendarControls } from "./CalendarControls"
import { useCropData } from "../cropProgress/useCropData"
import { actualsFor } from "./actuals"
import { CalendarTable } from "./CalendarTable"
import { GanttChart } from "./GanttChart"
import { monthDay } from "./format"
import { STAGES, buildRows, filterRows } from "./model"
import { tableColumns, tableRows } from "./tableData"

export function StatesCard({ data, crops }) {
  const { t, locale } = useLocale()
  const [view, setView] = useState("chart")
  const [cropId, setCropId] = useState(null)
  const [query, setQuery] = useState("")
  const chartRef = useRef(null)

  const crop = crops.find((c) => c.id === cropId) ?? crops[0]
  const all = useMemo(() => buildRows(data, crop), [data, crop])
  const rows = useMemo(() => filterRows(all, query), [all, query])
  const progress = useCropData()
  const actuals = useMemo(() => actualsFor(progress.data, crop.id), [progress.data, crop.id])
  const actualParts = STAGES.filter((s) => actuals?.national[s]).map((s) =>
    t("cbot.calendar.actual.part", {
      stage: t(`cbot.calendar.stage.${s}`),
      v: t("cbot.calendar.pct", { v: actuals.national[s].value }),
      date: monthDay(locale, actuals.national[s].period.slice(5)),
    }),
  )

  const cropName = crop.variant ? t(`cbot.calendar.variant.${crop.variant}`) : t(PRODUCT_LABEL_KEY[crop.product])
  const asTable = view === "table"
  const basis = t("cbot.calendar.basis")
  const legend = [
    { label: t("cbot.calendar.legend.span"), color: "var(--cal-span)" },
    { label: t("cbot.calendar.legend.active"), color: "var(--cal-core)" },
    { label: t("cbot.calendar.legend.today"), kind: "dash", color: "var(--foreground)" },
  ]

  let body
  if (rows.length === 0) {
    body = (
      <EmptyState icon={Search01Icon}>{t(query.trim() ? "cbot.calendar.empty.search" : "cbot.state.empty")}</EmptyState>
    )
  } else if (asTable) {
    body = <CalendarTable rows={rows} />
  } else {
    body = (
      <>
        <Legend items={legend} />
        <ChartBox holderRef={chartRef} height="auto" className="cbot-cal-chart">
          <GanttChart rows={rows} today={new Date()} cropName={cropName} actuals={actuals} />
        </ChartBox>
      </>
    )
  }

  return (
    <Card
      title={t("cbot.calendar.title")}
      subtitle={t("cbot.calendar.subtitle", { crop: cropName })}
      actions={
        <>
          <ViewToggle value={view} onChange={setView} visual="calendar" />
          <ExportPngButton
            kind={asTable ? "table" : "chart"}
            containerRef={chartRef}
            table={{ columns: tableColumns(t), rows: tableRows(rows, t, locale) }}
            title={`${t("cbot.nav.calendar")} · ${cropName}`}
            subtitle={asTable ? basis : `${basis} · ${t("cbot.calendar.png.key")}`}
            source={data.source}
            name={`calendar ${crop.id}`}
          />
        </>
      }
      footer={
        <CardFoot
          meta={<Freshness period={data.period} />}
          more={[
            asTable ? null : <TermText>{t("cbot.calendar.note.read")}</TermText>,
            t("cbot.calendar.note.method"),
            t("cbot.calendar.note.scope"),
          ]}
        />
      }
    >
      <CalendarControls crops={crops} cropId={crop.id} onCrop={setCropId} query={query} onQuery={setQuery} />
      <Note>
        <TermText>{t("cbot.calendar.note.typical", { page: t("cbot.nav.cropMap") })}</TermText>
      </Note>
      {actualParts.length ? (
        <p className="cbot-cal-actual t-callout">{t("cbot.calendar.actual.national", { parts: actualParts.join(" · ") })}</p>
      ) : null}
      {body}
    </Card>
  )
}
