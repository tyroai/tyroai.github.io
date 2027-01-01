import { useId, useMemo, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import { SearchField } from "@/components/common/SearchField"
import { fold } from "@/lib/fold"
import { useReport } from "../ReportContext"
import { isPerson } from "../lib/filters"
import { Option } from "./Option"

const SHOWN = 8

/**
 * Uzun listeli filtre başlığı: kapalıyken seçilenleri yazar; açınca arama ve en çok talepli sekiz
 * seçenek. `start`: açık başlasın.
 */
export function PickList({ dim, counts, picked, onPick, start = false }) {
  const { t, doc, words } = useReport()
  const id = useId()
  const [open, setOpen] = useState(start)
  const [query, setQuery] = useState("")
  const label = t(`tibotReport.dim.${dim}`)
  const items = useMemo(() => {
    if (!open) return []
    const named = (i) => dim === "error" || dim === "form" || doc.names[dim][i]
    const all = [...new Set([...picked, ...counts.keys()])].filter(named).map((i) => ({
      i,
      name: words.nameOf(doc, { kind: dim, id: i }),
      under: words.underOf(doc, { kind: dim, id: i }),
      count: counts.get(i) ?? 0,
    }))
    const q = fold(query.trim())
    // Seçilenler hep üstte görünür; gerisi çoktan aza.
    return all
      .filter((o) => !q || fold(`${o.name} ${o.under}`).includes(q))
      .sort((a, b) => picked.includes(b.i) - picked.includes(a.i) || b.count - a.count)
      .slice(0, Math.max(SHOWN, picked.length))
  }, [open, dim, doc, counts, picked, query, words])
  const said = picked.length > 0 && words.conditionOf(doc, dim, { [dim]: picked })[1]
  return (
    <section>
      <h4>
        <button
          type="button"
          className="trp-list-head w-full"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
        >
          <span>{label}</span>
          {said && <b data-private={isPerson(dim) ? "" : undefined}>{said}</b>}
          <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} aria-hidden="true" />
        </button>
      </h4>
      {open && (
        <div id={id} className="trp-list">
          {counts.size > SHOWN && (
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder={t("tibotReport.filter.search", { d: label })}
            />
          )}
          <ul>
            {items.map((o) => (
              <Option
                key={o.i}
                {...o}
                picked={picked.includes(o.i)}
                person={isPerson(dim)}
                onPick={() => onPick(o.i)}
              />
            ))}
          </ul>
          {!items.length && <p>{t("tibotReport.filter.none")}</p>}
        </div>
      )}
    </section>
  )
}
