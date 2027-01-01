// Kayıtlı görünümün tek satırlık anlatımı ve kaydederken önerilen adı.
import type { ReportDoc } from "./doc"
import { BUCKETS, DIMENSIONS, isPerson } from "./filters"
import { readView } from "./link"
import { NAME_MAX } from "./views"
import type { Words } from "./words"

type T = (key: string, vars?: Record<string, string | number>) => string

function partsOf(doc: ReportDoc, words: Words, t: T, query: string) {
  const { choice, prefer, filters } = readView(doc, new URLSearchParams(query))
  const period =
    typeof choice === "string"
      ? t(`tibotReport.preset.${choice}`)
      : choice && words.periodName(doc.base, choice)
  const named = (["status", "mark", ...DIMENSIONS, ...BUCKETS] as const)
    .filter((key) => filters[key].length > 0 && !isPerson(key))
    .map((key) => words.conditionOf(doc, key, { [key]: filters[key] })[1])
  if (filters.it) named.push(t("tibotReport.scope.it"))
  const versus =
    typeof prefer === "number"
      ? t("tibotReport.versus.custom", { p: words.day(doc.base, prefer) })
      : null
  return { period: period || "", named, versus }
}

export function viewDetail(doc: ReportDoc, words: Words, t: T, query: string): string {
  const { period, named, versus } = partsOf(doc, words, t, query)
  return [period, ...named, versus].filter(Boolean).join(" · ")
}

export function viewName(doc: ReportDoc, words: Words, t: T, query: string): string {
  const { period, named } = partsOf(doc, words, t, query)
  const name = [named[0], period].filter(Boolean).join(", ")
  return name.length > NAME_MAX ? `${name.slice(0, NAME_MAX - 1).trimEnd()}…` : name
}
