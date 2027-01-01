import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { useReport } from "../ReportContext"
import { BUCKETS, DIMENSIONS, isPerson, NO_FILTER, toggle } from "../lib/filters"

const MANY = 3

/** Açık filtreler: ne olduğu ve değeri; basınca kalkar. Hiçbiri açık değilse hiçbir şey çizilmez. */
export function ActiveFilters({ filters, onFilters }) {
  const { t, doc, words } = useReport()
  const chips = []
  for (const key of ["status", "mark", ...DIMENSIONS, ...BUCKETS]) {
    const list = filters[key]
    const person = isPerson(key)
    // Uzun seçim tek çipte toplanır.
    const groups = list.length > MANY ? [list] : list.map((id) => [id])
    for (const ids of groups) {
      const single = key === "status" || key === "mark"
      const [what, name] = words.conditionOf(doc, key, { [key]: single ? ids[0] : ids })
      const more = single && ids.length > 1 ? ` +${words.num(ids.length - 1)}` : ""
      chips.push({
        key: `${key}${ids.join()}`,
        what,
        name: name + more,
        person,
        next: ids.length > 1 ? { ...filters, [key]: [] } : toggle(filters, key, ids[0]),
      })
    }
  }
  if (filters.it)
    chips.push({
      key: "it",
      what: t("tibotReport.scope"),
      name: t("tibotReport.scope.it"),
      next: { ...filters, it: false },
    })
  if (!chips.length) return null
  return (
    <div className="trp-active" role="group" aria-label={t("tibotReport.filter")}>
      {chips.map((c) => (
        <button key={c.key} type="button" className="trp-chip" onClick={() => onFilters(c.next)}>
          <span className="sr-only">{t("tibotReport.filter.remove")} </span>
          <span>{c.what}</span>
          <b data-private={c.person ? "" : undefined}>{c.name}</b>
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2.2} aria-hidden="true" />
        </button>
      ))}
      {chips.length > 1 && (
        <ActionButton tone="plain" size="inline" onClick={() => onFilters(NO_FILTER)}>
          {t("tibotReport.filter.clear")}
        </ActionButton>
      )}
    </div>
  )
}
