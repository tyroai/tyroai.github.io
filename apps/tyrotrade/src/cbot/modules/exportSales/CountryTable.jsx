import { deltaDir } from "@/cbot/lib/excelExport"
import { Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import "./exportSales.css"

export function CountryTable({ columns, rows, caption }) {
  return (
    <Table className="cbot-fit cbot-country-table">
      <caption className="sr-only">{caption}</caption>
      <TableHeader>
        <TableRow>
          {columns.map((c, i) => (
            <TableHead key={c.key} data-col={c.key} className={i ? "text-right" : undefined}>
              <Term id={c.term}>{c.label}</Term>
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key} data-kind={row.kind} className={row.kind === "region" || row.kind === "total" ? "cbot-sales-group" : undefined}>
            {row.cells.map((cell, i) => (
              <TableCell key={columns[i].key} data-col={columns[i].key} data-dir={columns[i].delta ? deltaDir(cell) : undefined} className={i ? "text-right num" : undefined}>
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
