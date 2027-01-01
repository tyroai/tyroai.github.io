import { Delta, Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { DASH } from "./format"
import { METRIC_TERM } from "./terms"

function ItemLabel({ row, label }) {
  const term = METRIC_TERM[row.id]
  return (
    <span className={row.sub ? "cbot-wasde-sub" : "cbot-wasde-item"}>
      {term ? <Term id={term}>{label}</Term> : label}
      {row.unit ? <span className="cbot-wasde-unit t-callout l2">{row.unit}</span> : null}
    </span>
  )
}

export function WasdeTable({ model }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {model.columns.map((c) => (
            <TableHead key={c.label} title={c.title ?? undefined} className={cn(c.align === "right" && "text-right")}>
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
                <TableCell key={column.label} className={cn(i > 0 && "text-right num")}>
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
