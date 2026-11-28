import { Delta, Term } from "@/cbot/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DASH } from "./format"
import { GROUP_TERM } from "./terms"

/** Grup adı terim ipucu olur; haftalık değişim yön oku ve işaretle yazılır (renk tek başına taşımaz). */
function Cell({ column, text, group }) {
  if (column.key === "group") return <Term id={GROUP_TERM[group]}>{text}</Term>
  if (column.key === "change" && text !== DASH) return <Delta>{text}</Delta>
  return text
}

/** Katılımcı grubu tablosu (`tableModel.js`). İlk sütun metin, kalanı sayı (sağa hizalı, sabit genişlikli rakam). */
export function CotTable({ model, label }) {
  return (
    <Table aria-label={label}>
      <TableHeader>
        <TableRow>
          {model.columns.map((c) => (
            <TableHead key={c.key} className={c.align === "right" ? "text-right" : undefined}>
              {c.term ? <Term id={c.term}>{c.label}</Term> : c.label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {model.rows.map((row, r) => (
          <TableRow key={model.ids[r]}>
            {row.map((text, i) => (
              <TableCell key={model.columns[i].key} className={i === 0 ? undefined : "text-right num"}>
                <Cell column={model.columns[i]} text={text} group={model.ids[r]} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
