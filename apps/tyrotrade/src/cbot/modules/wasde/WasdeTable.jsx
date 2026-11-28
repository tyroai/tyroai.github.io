import { Delta, Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { DASH } from "./format"
import { METRIC_TERM } from "./terms"

/** Kalem adı: tanıdık olmayan kalemde terim ipucu, alt kalemde girinti. */
function ItemLabel({ row, label }) {
  const term = METRIC_TERM[row.id]
  return (
    <span className={row.sub ? "cbot-wasde-sub" : "cbot-wasde-item"}>
      {term ? <Term id={term}>{label}</Term> : label}
    </span>
  )
}

/**
 * Bilanço tablosu (`tableModel.js`): ilk iki sütun metin, kalanı sağa hizalı sayı. Değişim sütunu
 * yön oku taşır (renk tek başına anlam vermez); eksik değer hap olmadan "—" kalır.
 */
export function WasdeTable({ model }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {model.columns.map((c) => (
            <TableHead key={c.label} className={cn(c.align === "right" && "text-right")}>
              {c.term ? <Term id={c.term}>{c.label}</Term> : c.label}
              {c.sub ? <span className="t-callout cbot-wasde-head-sub">{c.sub}</span> : null}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {model.rows.map((row) => (
          <TableRow key={row.key}>
            {row.cells.map((cell, i) => {
              const column = model.columns[i]
              return (
                <TableCell key={column.label} className={cn(i === 1 && "l2", i > 1 && "text-right num")}>
                  {i === 0 ? <ItemLabel row={row} label={cell} /> : column.delta && cell !== DASH ? <Delta>{cell}</Delta> : cell}
                </TableCell>
              )
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
