import { Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

// `term` olan başlık ve ilk hücre jargonu satır içinde açıklar (cbot.term.<kimlik>).
const withTerm = (node, id) => (id ? <Term id={id}>{node}</Term> : node)

/**
 * Hazır tablo nesnesini (`tables.js`) çizer. `active` satır anahtarı haritadaki üzerine gelinen
 * eyaletle eşleşir; fare/odak değişimi `onActive`e iletilir.
 */
export function DataTable({ table, active, onActive }) {
  const { columns, rows } = table
  return (
    <Table className="cbot-crop-table">
      <TableHeader>
        <TableRow>
          {columns.map((c, i) => (
            <TableHead key={i} className={cn(c.align === "right" && "text-right")}>
              {withTerm(c.label, c.term)}
              {c.sub ? <span className="cbot-crop-sub num">{c.sub}</span> : null}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow
            key={r.key}
            className={r.bold ? "cbot-crop-strong" : undefined}
            data-state={active && active === r.key ? "selected" : undefined}
            onMouseEnter={onActive ? () => onActive(r.key) : undefined}
            onMouseLeave={onActive ? () => onActive(null) : undefined}
          >
            {r.cells.map((cell, i) => (
              <TableCell key={i} className={cn(columns[i].align === "right" && "text-right num")}>
                {i === 0 ? withTerm(cell, r.term) : cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
