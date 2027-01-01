import { Delta, Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DASH } from "./format"
import { METRIC_TERM } from "./terms"

export function WorldSheetTable({ model, parts, label }) {
  const [region, ...rest] = model.columns
  return (
    <div className="cbot-wasde-sheet">
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>
            <TableHead rowSpan={2} scope="col">
              {region.label}
            </TableHead>
            {model.groups.map((g) => (
              <TableHead key={g.id} colSpan={3} scope="colgroup" className="cbot-wasde-group" data-group-start>
                {METRIC_TERM[g.id] ? <Term id={METRIC_TERM[g.id]}>{g.label}</Term> : g.label}
              </TableHead>
            ))}
          </TableRow>
          <TableRow>
            {rest.map((c) => (
              <TableHead key={c.label} scope="col" className="text-right" data-group-start={c.part === "previous" || undefined}>
                {parts[c.part]}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {model.rows.map((row) => (
            <TableRow key={row.key} data-aggregate={row.aggregate || undefined}>
              {row.cells.map((cell, i) => {
                if (i === 0) {
                  return (
                    <TableCell key="region" className="cbot-wasde-region">
                      {cell}
                    </TableCell>
                  )
                }
                const column = model.columns[i]
                return (
                  <TableCell key={column.label} className="text-right num" data-group-start={column.part === "previous" || undefined}>
                    {column.delta && cell !== DASH ? <Delta>{cell}</Delta> : cell}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
