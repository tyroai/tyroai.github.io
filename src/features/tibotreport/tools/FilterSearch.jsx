import { useMemo } from "react"
import { fold } from "@/lib/fold"
import { useReport } from "../ReportContext"
import { DIMENSIONS, isPerson } from "../lib/filters"
import { Option } from "./Option"

const SHOWN = 12

/** Tek kutudan bütün listeler: adı ya da yeri eşleşenler, türüyle birlikte, çoktan aza. */
export function FilterSearch({ query, counts, draft, onPick }) {
  const { t, doc, words } = useReport()
  const found = useMemo(() => {
    const q = fold(query.trim())
    const out = []
    for (const dim of DIMENSIONS)
      for (const [id, count] of counts[dim]) {
        if (dim !== "topic" && dim !== "error" && dim !== "form" && !doc.names[dim][id]) continue
        const name = words.nameOf(doc, { kind: dim, id })
        const under = words.underOf(doc, { kind: dim, id })
        if (fold(`${name} ${under}`).includes(q)) out.push({ dim, id, count, name, under })
      }
    // Baştan eşleşen önce.
    const starts = (o) => (fold(o.name).startsWith(q) ? 1 : 0)
    return out.sort((a, b) => starts(b) - starts(a) || b.count - a.count).slice(0, SHOWN)
  }, [query, counts, doc, words])
  if (!found.length) return <p className="trp-none">{t("tibotReport.filter.none")}</p>
  return (
    <ul className="trp-found">
      {found.map((o) => (
        <Option
          key={`${o.dim}${o.id}`}
          name={o.name}
          under={[t(`tibotReport.dim.${o.dim}`), o.under].filter(Boolean).join(" · ")}
          count={o.count}
          picked={draft[o.dim].includes(o.id)}
          person={isPerson(o.dim)}
          onPick={() => onPick(o.dim, o.id)}
        />
      ))}
    </ul>
  )
}
