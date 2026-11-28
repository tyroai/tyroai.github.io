import { Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import "./exportInspections.css"

/**
 * Ulusal ve hedef tablosunun ortak çizimi: ilk iki sütun metin, sonrası sayıdır (sağa dayalı).
 * `columns`: [{ key, label, term? }]; `rows`: string[][]; `marked`: öne çıkan satırın dizini.
 */
export function InspTable({ columns, rows, marked, caption }) {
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
          <TableRow key={ri} className={ri === marked ? "cbot-insp-mark" : undefined}>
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
