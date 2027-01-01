// Sunumun içi: hangi slaytlar var ve her birinin başlığı. Başlık konu adı değil, verinin söylediği
// cümledir. Filtreyle boş ya da tek kalemlik kalan slayt hiç çıkmaz. Slaytlarda kişi adı yok.
import { flowIn, type Flow } from "../lib/flow"
import type { ReportDoc } from "../lib/doc"
import { presetPeriod, rangeOf } from "../lib/period"
import { verdictOf } from "../lib/verdict"
import type { Words } from "../lib/words"
import type { ReportModel } from "../useReportModel"

export const SLIDES = [
  "cover",
  "glance",
  "figures",
  "topics",
  "depts",
  "flow",
  "waiting",
  "progress",
  "steps",
] as const
export type SlideKey = (typeof SLIDES)[number]
type Say = (key: string, vars?: Record<string, string | number>) => string

const LEAD = 3

/** Son 12 ayın gelen ve kapananı. */
export const yearFlow = (doc: ReportDoc, model: ReportModel): Flow =>
  flowIn(doc, model.all, rangeOf(doc.base, doc.today, presetPeriod(doc.base, doc.today, "m12")))

export function slidesOf(model: ReportModel): SlideKey[] {
  const has: Partial<Record<SlideKey, boolean>> = {
    topics: model.topics.length > 1,
    depts: model.depts.length > 1,
    waiting: model.backlog.open > 0,
    progress: model.progress.length > 0,
    steps: model.roots.advice.length > 0,
  }
  return SLIDES.filter((key) => has[key] ?? true)
}

/** İlk üçün payı; üçten fazla kalem yoksa söylenecek bir şey de yok. */
function leadShare(items: { count: number }[], total: number): number | null {
  if (items.length <= LEAD || !total) return null
  return items.slice(0, LEAD).reduce((n, r) => n + r.count, 0) / total
}

export function headlineOf(
  key: SlideKey,
  { doc, model, words, t }: { doc: ReportDoc; model: ReportModel; words: Words; t: Say },
): string {
  const { stat, before, figures, backlog, progress, roots } = model
  const plain = t(`tibotReport.present.${key}`)
  if (key === "glance") {
    const verdict = verdictOf(stat.count, before?.count ?? null, figures)
    return verdict ? words.verdict(verdict)[0].replace(/\.$/, "") : plain
  }
  if (key === "figures" && before)
    return t("tibotReport.present.figures.said", {
      g: words.num(figures.filter((f) => f.tone === "good").length),
      b: words.num(figures.filter((f) => f.tone === "watch").length),
    })
  if (key === "topics" || key === "depts") {
    const share = leadShare(model[key], stat.count)
    return share ? t(`tibotReport.present.${key}.said`, { p: words.pct(share) }) : plain
  }
  if (key === "flow") {
    const flow = yearFlow(doc, model)
    const grew = flow.in - flow.out
    const way = grew > 0 ? "up" : grew < 0 ? "down" : "flat"
    return t(`tibotReport.present.flow.${way}`, { n: words.num(Math.abs(grew)) })
  }
  if (key === "waiting" && backlog.old)
    return t("tibotReport.present.waiting.said", {
      n: words.num(backlog.open),
      m: words.num(backlog.old),
    })
  if (key === "progress")
    return t("tibotReport.present.progress.said", {
      n: words.num(progress.length),
      g: words.num(progress.filter((p) => p.now < p.before).length),
    })
  if (key === "steps")
    return t("tibotReport.present.steps.said", { n: words.num(roots.advice.length) })
  return plain
}
