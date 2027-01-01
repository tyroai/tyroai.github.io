import { useMemo } from "react"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { useCbotData } from "@/cbot/data/useCbotData"
import { Card, CardFoot, Note, Skeleton, Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useLocale } from "@/hooks/useLocale"
import { myLabel } from "./numeric"
import { targetModel, targetTable } from "./target"

export function TargetCard({ snapshot, rows, product, productName }) {
  const { t } = useLocale()
  const wasde = useCbotData("wasde")
  const model = useMemo(
    () => (wasde.status === "ready" ? targetModel(snapshot, rows, wasde.data, product) : null),
    [wasde.status, wasde.data, snapshot, rows, product],
  )
  const heading = t("cbot.exportSales.target.title")
  const subtitle = t("cbot.exportSales.target.subtitle", { product: productName, my: myLabel(snapshot.my), week: snapshot.week })

  if (!model) {
    return (
      <Card title={heading} subtitle={subtitle}>
        {wasde.status === "error" ? <Note tone="warn">{t("cbot.exportSales.target.error")}</Note> : <Skeleton height="8rem" />}
      </Card>
    )
  }

  const table = targetTable(model, t)
  const missing = !model.rows[0].target
  return (
    <Card
      title={heading}
      subtitle={subtitle}
      actions={
        <ExportPngButton
          kind="table"
          table={table}
          title={`${productName} · ${heading}`}
          subtitle={subtitle}
          source={t("cbot.exportSales.target.source")}
          name={`export-sales-${product}-target`}
        />
      }
      footer={
        <CardFoot
          notes={[t("cbot.exportSales.target.note")]}
          more={[t("cbot.exportSales.target.method"), t("cbot.exportSales.target.units"), t("cbot.exportSales.target.basis")]}
        />
      }
    >
      {missing ? <Note tone="warn">{t("cbot.exportSales.target.none")}</Note> : null}
      <Table className="cbot-fit">
        <caption className="sr-only">{heading}</caption>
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
            <TableRow key={model.rows[ri].id} className={ri === 0 ? "cbot-sales-group" : undefined}>
              {cells.map((cell, i) => (
                <TableCell key={table.columns[i].key} className={table.columns[i].align === "right" ? "text-right num" : undefined}>
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}
