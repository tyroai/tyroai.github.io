import { useMemo, useRef, useState } from "react"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { DataState } from "@/cbot/components/DataState"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Freshness } from "@/cbot/components/Freshness"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { useCbotData } from "@/cbot/data/useCbotData"
import { domainStyle } from "@/cbot/domains"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { Card, CardFoot, ChartBox, EmptyState, Legend, Note, TermText } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"
import { CalendarControls } from "./CalendarControls"
import { CalendarTable } from "./CalendarTable"
import { GanttChart } from "./GanttChart"
import { buildRows, cropsFor, filterRows } from "./model"
import { tableColumns, tableRows } from "./tableData"
import "./calendar.css"

// Kanca burada yeniden ihraç edilir: Dashboard modül adresinden okur. Hızlı yenileme kuralı
// yalnız geliştirme sırasında bu dosyanın tam yenilenmesine yol açar.
// eslint-disable-next-line react-refresh/only-export-components
export { useCalendarHeadline } from "./useCalendarHeadline"

/** Seçili ürünün eyalet bazında ekim-hasat takvimi: Gantt grafiği (varsayılan) ya da tablo. */
export function CalendarView({ product }) {
  const { t, locale } = useLocale()
  const { status, data } = useCbotData("calendar")
  const [view, setView] = useState("chart")
  const [cropId, setCropId] = useState(null)
  const [query, setQuery] = useState("")
  const chartRef = useRef(null)

  const crops = useMemo(() => cropsFor(data, product), [data, product])
  const crop = crops.find((c) => c.id === cropId) ?? crops[0]
  const all = useMemo(() => (crop ? buildRows(data, crop) : []), [data, crop])
  const rows = useMemo(() => filterRows(all, query), [all, query])

  if (status !== "ready" || !crop) return <DataState status={status} empty={status === "ready"} />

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
          <GanttChart rows={rows} today={new Date()} cropName={cropName} />
        </ChartBox>
      </>
    )
  }

  return (
    <div className="cbot-cal" style={domainStyle("calendar")}>
      <Card
        title={t("cbot.calendar.title")}
        subtitle={t("cbot.calendar.subtitle", { crop: cropName })}
        actions={
          <>
            <ViewToggle value={view} onChange={setView} />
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
        {body}
      </Card>
    </div>
  )
}
