import { Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import "./exportInspections.css"

export function InspTable({ columns, rows, marked, caption }) {
  const isMarked = (ri) => (Array.isArray(marked) ? marked.includes(ri) : ri === marked)
  return (
    <Table>
      <caption className="sr-only">{caption}</caption>
      <TableHeader>
        <TableRow>
          {columns.map((c, i) => (
            <TableHead key={c.key} className={i > 1 ? "text-right" : undefined}>
              <Term id={c.term}>{c.label}</Term>
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, ri) => (
          <TableRow key={ri} className={isMarked(ri) ? "cbot-insp-mark" : undefined}>
            {row.map((cell, i) => (
              <TableCell key={i} className={i > 1 ? "text-right num" : undefined}>
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
