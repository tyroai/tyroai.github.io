import { useMemo } from "react"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { useCbotData } from "@/cbot/data/useCbotData"
import { seasonProgress } from "@/cbot/export/archiveModel"
import { useWithArchive } from "@/cbot/modules/wasde/archive"
import { Card, CardFoot, Note, Skeleton, Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useLocale } from "@/hooks/useLocale"
import { isNum } from "./numeric"
import { progressTable } from "./progressModel"

export function SeasonProgressCard({ rows, product, productName, toggle }) {
  const { t } = useLocale()
  const wasdeFile = useCbotData("wasde")
  const wasde = useWithArchive(wasdeFile.data)
  const model = useMemo(() => (wasde ? seasonProgress(rows, wasde, product) : null), [rows, wasde, product])
  const title = t("cbot.exportSales.progress.title")
  const subtitle = t("cbot.exportSales.progress.subtitle", { product: productName, week: model?.week ?? rows.at(-1)?.[2] })

  if (!model) {
    return (
      <Card title={title} subtitle={subtitle} actions={toggle}>
        {wasdeFile.status === "error" ? <Note tone="warn">{t("cbot.exportSales.target.error")}</Note> : <Skeleton height="16rem" />}
      </Card>
    )
  }

  const table = progressTable(model, t)
  const last = table.columns.length - 1
  return (
    <Card
      title={title}
      subtitle={subtitle}
      actions={
        <>
          {toggle}
          <ExportPngButton
            kind="table"
            table={table}
            title={t("cbot.exportSales.progress.pngTitle", { product: productName, week: model.week })}
            subtitle={subtitle}
            source={t("cbot.exportSales.target.source")}
            name={`export-sales-${product}-progress`}
          />
        </>
      }
      footer={<CardFoot notes={[t("cbot.exportSales.progress.note")]} more={[t("cbot.exportSales.progress.method")]} />}
    >
      <Table className="cbot-fit cbot-progress-table">
        <caption className="sr-only">{title}</caption>
        <TableHeader>
          <TableRow>
            {table.columns.map((c) => (
              <TableHead key={c.key} className={c.align === "right" ? "text-right" : undefined}>
                <Term id={c.term}>{c.label}</Term>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.rows.map((cells, ri) => (
            <TableRow key={cells[0]} className={ri === table.current ? "cbot-sales-group" : undefined}>
              {cells.map((cell, i) => (
                <TableCell key={table.columns[i].key} className={table.columns[i].align === "right" ? "text-right num" : undefined}>
                  {i === last && isNum(table.shares[ri]) ? (
                    <span className="cbot-progress">
                      <span className="cbot-progress-track" aria-hidden="true">
                        <span className="cbot-progress-fill" style={{ "--p": `${Math.min(100, table.shares[ri])}%` }} />
                      </span>
                      {cell}
                    </span>
                  ) : (
                    cell
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}
