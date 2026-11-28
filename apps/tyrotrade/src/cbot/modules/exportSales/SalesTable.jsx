import { Fragment } from "react"
import { Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { METRIC_TERM } from "./salesTableModel"
import "./exportSales.css"

/** Bu hafta / geçen hafta / geçen yıl tablosu; hücreler `salesTableModel.js`ten hazır gelir. */
export function SalesTable({ columns, groups }) {
  const { t } = useLocale()
  return (
    <Table>
      <caption className="sr-only">{t("cbot.exportSales.title.table")}</caption>
      <TableHeader>
        <TableRow>
          {columns.map((c, i) => (
            <TableHead key={c.key} className={i ? "text-right" : undefined}>
              <Term id={c.term}>{c.label}</Term>
              {c.date ? <span className="cbot-sales-date t-callout l2">{formatDate(c.date)}</span> : null}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {groups.map((g) => (
          <Fragment key={g.group}>
            <TableRow className="cbot-sales-group">
              <TableCell colSpan={columns.length} className="t-head">
                <Term id={g.term}>{g.label}</Term>
              </TableCell>
            </TableRow>
            {g.rows.map((row) => (
              <TableRow key={`${g.group}-${row.id}`}>
                {row.cells.map((cell, i) => (
                  <TableCell key={i} className={i ? "text-right num" : undefined}>
                    {i ? cell : <Term id={METRIC_TERM[row.id]}>{cell}</Term>}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  )
}
