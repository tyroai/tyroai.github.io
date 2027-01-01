import { useMemo, useState } from "react"
import Database01Icon from "@hugeicons/core-free-icons/Database01Icon"
import { CbotCard } from "@/cbot/components/CbotCard"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Freshness } from "@/cbot/components/Freshness"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { CardFoot, Controls, EmptyState, TermText } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { ReleaseSource } from "./ReleaseSource"
import { Pick } from "./WasdeControls"
import { WorldSheetTable } from "./WorldSheetTable"
import { useWasdeFormat } from "./format"
import { downloadTable, SHEET_METRICS, sheetGroups, sheetPeriods, sheetRows, sheetTable } from "./worldSheetModel"

export function WorldSheet({ index, product, i, releases, release, onRelease, freshness }) {
  const { t } = useLocale()
  const fmt = useWasdeFormat()
  const [pick, setPick] = useState({ period: null, metric: "all" })
  const groups = useMemo(() => sheetGroups(index, product), [index, product])
  const periods = useMemo(() => sheetPeriods(groups, product, i), [groups, product, i])
  const period = periods.includes(pick.period) ? pick.period : periods.at(-1)
  const productName = t(PRODUCT_LABEL_KEY[product])
  const title = t("cbot.wasde.sheet.card")

  if (groups.length === 0 || !period) {
    return (
      <CbotCard title={title} subtitle={productName}>
        <EmptyState icon={Database01Icon}>{t(groups.length === 0 ? "cbot.wasde.sheet.none" : "cbot.wasde.empty")}</EmptyState>
      </CbotCard>
    )
  }

  const cur = index.releases[i]
  const prev = i > 0 ? index.releases[i - 1] : null
  const { unit, rows } = sheetRows(groups, product, { period, i, name: fmt.region })
  const present = SHEET_METRICS.filter((id) => rows.some((r) => r.cells[id]))
  const metric = present.includes(pick.metric) ? pick.metric : "all"
  const metricName = (id) => (id === "stu" ? `${t("cbot.wasde.m.stu")} (${t("cbot.wasde.unit.pct")})` : t(`cbot.wasde.m.${id}`))
  const parts = {
    previous: prev ? fmt.monthYear(prev.date) : "—",
    current: fmt.monthYear(cur.date),
    change: t("cbot.wasde.col.change"),
  }
  const model = sheetTable({
    rows,
    metrics: metric === "all" ? present : [metric],
    labels: { region: t("cbot.wasde.controls.region"), ...parts, metric: metricName, name: fmt.region },
    fmt,
  })
  const subtitle = [productName, period, t("cbot.wasde.release.title", { month: fmt.monthLong(cur.date) }), fmt.unit(unit)].join(" · ")

  return (
    <CbotCard
      title={title}
      subtitle={subtitle}
      actions={
        <ExportPngButton
          kind="table"
          table={downloadTable(model)}
          title={`${productName} · ${title}`}
          subtitle={[period, fmt.unit(unit)].join(" · ")}
          source={t("cbot.wasde.png.source", { number: cur.number, date: formatDate(cur.date) })}
          name={`wasde-${product}-world-${period}-${metric}`}
        />
      }
      footer={
        <CardFoot
          meta={<Freshness {...freshness} />}
          notes={[<ReleaseSource key="src" releases={index.releases} i={i} fmt={fmt} />]}
          more={[
            prev ? null : t("cbot.wasde.sheet.noPrevious"),
            t("cbot.wasde.sheet.note.regions"),
            t("cbot.wasde.sheet.note.diff"),
            <TermText key="world">{t("cbot.wasde.note.world")}</TermText>,
            <TermText key="country">{t("cbot.wasde.note.country")}</TermText>,
          ]}
        />
      }
    >
      <Controls>
        <Pick
          label={t("cbot.wasde.controls.metric")}
          value={metric}
          onChange={(m) => setPick((p) => ({ ...p, metric: m }))}
          options={[["all", t("cbot.wasde.sheet.allItems")], ...present.map((id) => [id, metricName(id)])]}
        />
        <Pick label={t("cbot.wasde.controls.release")} value={release} onChange={onRelease} options={releases} />
        <Pick
          label={t("cbot.wasde.controls.year")}
          value={period}
          onChange={(y) => setPick((p) => ({ ...p, period: y }))}
          options={periods.map((y) => [y, y])}
        />
      </Controls>
      <WorldSheetTable model={model} parts={parts} label={title} />
    </CbotCard>
  )
}
