import { Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useLocale } from "@/hooks/useLocale"
import { tableColumns, tableRows } from "./tableData"

// Sütun biçimi: eyalet kalın, aşama ikincil, tarihler sabit genişlikli rakamlı.
const CELL_CLASS = ["t-head", "l2", "num", "num", "num"]

/** Eyalet başına iki satır (ekim, hasat). Başlıktaki terimler ipucu açar. */
export function CalendarTable({ rows }) {
  const { t, locale } = useLocale()
  const columns = tableColumns(t)
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((c) => (
            <TableHead key={c.key}>{c.term ? <Term id={c.term}>{c.label}</Term> : c.label}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {tableRows(rows, t, locale).map((cells, i) => (
          <TableRow key={`${cells[0]}-${i % 2}`}>
            {cells.map((cell, ci) => (
              <TableCell key={columns[ci].key} className={CELL_CLASS[ci]}>
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
