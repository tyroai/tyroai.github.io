import { useRef, useState } from "react"
import Database01Icon from "@hugeicons/core-free-icons/Database01Icon"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { ViewToggle } from "@/cbot/components/ViewToggle"
import { DOMAIN_HUE } from "@/cbot/domains"
import { Card, CardFoot, ChartBox, Controls, EmptyState, Field, Legend, Note, TermText } from "@/cbot/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useLocale } from "@/hooks/useLocale"
import { MapPanel } from "./MapPanel"
import { SimpleTable } from "./SimpleTable"
import { WorldChart } from "./WorldChart"
import { publishedMonths } from "./world"
import { countryName, worldColumns, worldTableRows } from "./worldTable"

const PHASE_STYLE = { "--cal-plant": DOMAIN_HUE.crop, "--cal-harvest": DOMAIN_HUE.calendar }

function CountryPick({ countries, value, onChange }) {
  const { t } = useLocale()
  const label = t("cbot.calendar.world.country")
  return (
    <Field label={label}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("cbot.calendar.world.all")}</SelectItem>
          {countries.map((c) => (
            <SelectItem key={c.cc} value={c.cc}>
              {countryName(t, c.cc)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

export function WorldCard({ countries, shown, country, onCountry, meta, source, cropName }) {
  const { t, locale } = useLocale()
  const [view, setView] = useState("chart")
  const chartRef = useRef(null)
  const asTable = view === "table"
  const one = country === "all" ? null : shown[0] ?? null
  const period = meta?.rankingPeriod
  const columns = worldColumns(t, period)
  const rows = worldTableRows(shown, t, locale)
  const basis = t("cbot.calendar.world.basis")
  const legend = ["plant", "mid", "harvest"].map((p) => ({ label: t(`cbot.calendar.phase.${p}`), color: `var(--cal-${p})` }))
  const pngLegend = ["plant", "mid", "harvest"].map((p) => ({ label: t(`cbot.calendar.phase.${p}`), cssVar: `--cal-${p}` }))

  let body
  if (countries.length === 0) {
    body = <EmptyState icon={Database01Icon}>{t("cbot.calendar.world.empty")}</EmptyState>
  } else if (asTable) {
    body = <SimpleTable columns={columns} rows={rows} />
  } else {
    body = (
      <>
        <Legend items={[...legend, { label: t("cbot.calendar.legend.today"), kind: "dash", color: "var(--foreground)" }]} />
        <ChartBox holderRef={chartRef} height="auto" className="cbot-cal-chart">
          <WorldChart countries={shown} today={new Date()} cropName={cropName} />
        </ChartBox>
      </>
    )
  }

  return (
    <div className="cbot-cal" style={PHASE_STYLE}>
      <Card
        title={t("cbot.calendar.world.title")}
        subtitle={
          one
            ? t("cbot.calendar.world.subtitleOne", { crop: cropName, country: countryName(t, one.cc) })
            : t("cbot.calendar.world.subtitle", { crop: cropName, period: period ?? "—" })
        }
        actions={
          <>
            <ViewToggle value={view} onChange={setView} visual="calendar" />
            <ExportPngButton
              kind={asTable ? "table" : "chart"}
              containerRef={chartRef}
              table={{ columns, rows }}
              legend={pngLegend}
              title={`${t("cbot.calendar.world.title")} · ${cropName}`}
              subtitle={asTable ? basis : `${basis} · ${t("cbot.calendar.world.png.key")}`}
              source={source}
              name={`calendar world ${cropName} ${country}`}
            />
          </>
        }
        footer={
          <CardFoot
            meta={
              <p className="cbot-fresh t-callout l2">
                {t("cbot.calendar.world.meta", { months: publishedMonths(shown).join(", ") || "—", period: period ?? "—" })}
              </p>
            }
            more={[
              t("cbot.calendar.world.more.method"),
              t("cbot.calendar.world.more.share", { period: period ?? "—" }),
              t("cbot.calendar.world.more.seasons"),
              t("cbot.calendar.world.more.scope"),
            ]}
          />
        }
      >
        {countries.length > 0 ? (
          <Controls>
            <CountryPick countries={countries} value={country} onChange={onCountry} />
          </Controls>
        ) : null}
        <Note>
          <TermText>{t("cbot.calendar.world.note.typical")}</TermText>
        </Note>
        {body}
        {countries.length > 0 ? <MapPanel country={one} cropName={cropName} pageUrl={meta?.pageUrl} /> : null}
      </Card>
    </div>
  )
}
