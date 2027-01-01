import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export function SimpleTable({ columns, rows }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((c) => (
            <TableHead key={c.key} className={c.align === "right" ? "num cbot-cal-num" : undefined}>
              {c.label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((cells, i) => (
          <TableRow key={`${cells[0]}-${cells[1]}-${i}`}>
            {cells.map((cell, ci) => (
              <TableCell key={columns[ci].key} className={ci === 0 ? "t-head" : columns[ci].align === "right" ? "num cbot-cal-num" : "l2"}>
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
