// Maile ya da sohbete yapıştırılacak özet: dönem, tek cümle, altı gösterge ve bağlantı. Kişi adı yok.
import type { ReportDoc } from "./doc"
import { BUCKETS, DIMENSIONS, isPerson, type Filters } from "./filters"
import type { ReportModel } from "../useReportModel"
import type { Period } from "./period"
import { verdictOf } from "./verdict"
import type { Words } from "./words"

interface From {
  doc: ReportDoc
  model: ReportModel
  period: Period
  filters: Filters
  waiting: boolean
  words: Words
  t: (key: string, vars?: Record<string, string | number>) => string
}

export function summaryOf(
  { doc, model, period, filters, waiting, words, t }: From,
  link: string,
): string {
  const { stat, before, figures, backlog } = model
  const verdict = verdictOf(stat.count, before?.count ?? null, figures)
  const count = t("tibotReport.context.count", {
    n: words.num(waiting ? backlog.open : stat.count),
  })
  const lines = figures.map((f) => {
    const was =
      f.before == null ? "" : ` (${t("tibotReport.was", { v: words.metric(f.key, f.before) })})`
    return `• ${t(`tibotReport.metric.${f.key}`)}: ${words.metric(f.key, f.now)}${was}`
  })
  const narrowed = (["status", "mark", ...DIMENSIONS, ...BUCKETS] as const)
    .filter((key) => filters[key].length > 0 && !isPerson(key))
    .map((key) => words.conditionOf(doc, key, { [key]: filters[key] }).join(": "))
  return [
    `${t("tibotReport.eyebrow")} · ${waiting ? t("tibotReport.now") : words.periodName(doc.base, period)}`,
    count,
    ...narrowed,
    ...(waiting || !verdict ? [] : [words.verdict(verdict).filter(Boolean).join(" ")]),
    ...(waiting ? [] : ["", ...lines]),
    "",
    link,
  ].join("\n")
}
