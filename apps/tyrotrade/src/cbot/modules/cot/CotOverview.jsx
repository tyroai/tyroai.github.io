import { useMemo } from "react"
import { DataState } from "@/cbot/components/DataState"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Freshness } from "@/cbot/components/Freshness"
import { useCbotData } from "@/cbot/data/useCbotData"
import { Card, CardFoot, Controls, Delta, Field, Note, Segmented, Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { DASH } from "./format"
import { BASES, releasedFor, seriesFor } from "./logic"
import { OVERVIEW_COLUMNS, buildOverviewTable, overviewPeriod, overviewSections, recordsFrom } from "./overview"
import { pngTable } from "./tableModel"
import { BASIS_TERM, GROUP_TERM, OI_TERM, RECORD_TERM } from "./terms"
import { useCotBasis } from "./useCotBasis"
import { useCotFormat } from "./useCotFormat"
import "./cot.css"

const SOURCE = "CFTC · Disaggregated COT"
const GROUP_IDS = [...new Set(OVERVIEW_COLUMNS.map((c) => c.group))]
const SPAN = Object.fromEntries(GROUP_IDS.map((g) => [g, OVERVIEW_COLUMNS.filter((c) => c.group === g).length]))
const STARTS = new Set(GROUP_IDS.map((g) => OVERVIEW_COLUMNS.find((c) => c.group === g).key))
const groupTerm = (id) => (id === "oi" ? OI_TERM : GROUP_TERM[id])

function Cell({ column, text }) {
  if (column.kind === "change" && text !== DASH) return <Delta>{text}</Delta>
  return text
}

export function CotOverview() {
  const { t } = useLocale()
  const fmt = useCotFormat()
  const cot = useCbotData("cot")
  const manifest = useCbotData("manifest")
  const [basis, setBasis] = useCotBasis()
  const sections = useMemo(() => overviewSections(cot.data, basis), [cot.data, basis])

  if (cot.status !== "ready" || sections.length === 0) {
    return <DataState status={cot.status} empty emptyKey="cbot.cot.empty" />
  }

  const model = buildOverviewTable(sections, fmt, t)
  const period = overviewPeriod(sections)
  const basisName = t(`cbot.cot.basis.${basis}`)
  const range = [period.from ? formatDate(period.from) : null, formatDate(period.to)].filter(Boolean).join(" – ")
  const first = sections[0].rows[0]
  const meta = manifest.data?.sources?.cot
  const from = recordsFrom(sections)
  const title = t("cbot.cot.ov.title")

  return (
    <Card
      title={title}
      subtitle={
        <>
          <Term id={BASIS_TERM[basis]}>{basisName}</Term> · {range}
        </>
      }
      actions={
        <ExportPngButton
          kind="table"
          table={pngTable(model)}
          title={`${title} · ${t("cbot.nav.cot")}`}
          subtitle={`${basisName} · ${range}`}
          source={`${SOURCE} · ${t("cbot.cot.sourceUnit")}`}
          name={`cot-overview-${basis}`}
        />
      }
      footer={
        <CardFoot
          meta={
            <Freshness
              period={period.to}
              releasedAt={releasedFor(cot.data, basis, seriesFor(cot.data, basis, first.code))}
              fetchedAt={meta?.fetchedAt}
            />
          }
          notes={[t("cbot.cot.sourceLine"), t("cbot.cot.ov.noSum")]}
          more={[
            from ? t("cbot.cot.ov.recordNote", { from: formatDate(from) }) : null,
            t("cbot.cot.ov.changeNote"),
            t(`cbot.cot.basis.${basis}.note`),
            t("cbot.cot.disclaimer"),
          ]}
        />
      }
    >
      <Controls>
        <Field label={t("cbot.cot.basis")}>
          <Segmented
            value={basis}
            onChange={setBasis}
            label={t("cbot.cot.basis")}
            options={BASES.map((id) => ({ value: id, label: t(`cbot.cot.basis.${id}.short`), title: t(`cbot.term.${BASIS_TERM[id]}`) }))}
          />
        </Field>
      </Controls>
      {meta?.status === "error" ? (
        <Note tone="warn" role="alert">
          {t("cbot.cot.stale", { period: formatDate(period.to) })}
        </Note>
      ) : null}
      <Table aria-label={title} className="cbot-cot-ov">
        <TableHeader>
          <TableRow>
            <TableHead rowSpan={2} data-sticky>
              {model.columns[0].label}
            </TableHead>
            {GROUP_IDS.map((g) => (
              <TableHead key={g} colSpan={SPAN[g]} data-start className="text-center">
                <Term id={groupTerm(g)}>{t(`cbot.cot.ov.group.${g}`)}</Term>
              </TableHead>
            ))}
          </TableRow>
          <TableRow>
            {model.columns.slice(1).map((c) => (
              <TableHead key={c.key} className="text-right" data-start={STARTS.has(c.key) || undefined}>
                {c.sub.startsWith("rec") ? <Term id={RECORD_TERM}>{c.head}</Term> : c.head}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {model.rows.map((row, r) =>
            model.meta[r].section ? (
              <TableRow key={model.meta[r].section} data-section>
                <TableCell colSpan={model.columns.length} className="t-head">
                  {row[0]}
                </TableCell>
              </TableRow>
            ) : (
              <TableRow key={model.meta[r].code}>
                <TableCell data-sticky>{row[0]}</TableCell>
                {model.columns.slice(1).map((c, i) => (
                  <TableCell key={c.key} className="text-right num" data-start={STARTS.has(c.key) || undefined}>
                    <Cell column={c} text={row[i + 1]} />
                  </TableCell>
                ))}
              </TableRow>
            ),
          )}
        </TableBody>
      </Table>
    </Card>
  )
}
