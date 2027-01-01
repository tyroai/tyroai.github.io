// Kök Neden'in yol göstereni: rakamlardan sabit kurallarla "ne görüyoruz, neden olabilir, ne yapmalı".
// Dört tür adım var; her biri dönemde en çok talebi etkileyen adayıyla girer, çok etkileyen önce gelir.
import { deptOf, FLAG, type ReportDoc } from "./doc"
import type { Column } from "./filters"
import type { Pick } from "./insights"
import { groupBy, median } from "./stats"

const ENOUGH = 15
const FEW = 5
const REPEAT_SHARE = 0.5
const QUICK_HOURS = 8
const FORMLESS_SHARE = 0.2
const PASSED_SHARE = 0.25
/** Bir iki kişinin tekrarı departmana eğitim gerektirmez. */
const GROUP = 3

type Skip = (kind: Column, id: number) => boolean
/** Bir kalem ve kaç kez geçtiği. */
export interface Tally {
  id: number
  count: number
}

const share = (doc: ReportDoc, rows: number[], bit: number) =>
  rows.length ? rows.filter((i) => doc.cols.flags[i] & bit).length / rows.length : 0

/** Öneri bir ekibe gider: departmanı girilmemiş kişiler ekip değildir. */
export const isTeamed = (doc: ReportDoc, dept: number) => deptOf(doc.names.dept[dept]).name !== ""

/** En çok geçen kalem; adı boş olan (formsuz, bilinmeyen) sayılmaz. */
function topOf(doc: ReportDoc, rows: number[], column: Exclude<Column, "topic">): Tally | null {
  let best: Tally | null = null
  for (const [id, list] of groupBy(doc, rows, column))
    if (
      doc.names[column][id] &&
      (column !== "dept" || isTeamed(doc, id)) &&
      list.length > (best?.count ?? 0)
    )
      best = { id, count: list.length }
  return best
}

export type FormKind = "issue" | "request" | null
/**
 * Formun adı ne istendiğini söyler: sorun bildiriyorsa kaynağında çözülür, iş istiyorsa otomatik akışa
 * aday olur. Adından anlaşılmayan form iki listeye de girmez.
 */
export function formKind(name: string): FormKind {
  const text = name.toLocaleLowerCase("tr")
  if (/sorun|hata|problem|error|issue|açılmıyor|çalışmıyor|alamıyor|gelmiyor/.test(text))
    return "issue"
  return /talep|talebi|tanımla|sıfırla|açılış|yetki|request/.test(text) ? "request" : null
}

export interface FormFinding {
  id: number
  count: number
  perMonth: number
  hours: number
  repeat: number
  passed: number
  team: Tally | null
  dept: Tally | null
}
/** Sık açılan formlar, çoktan aza: sorun bildirenler ve kısa sürede biten iş istekleri. */
export function formsOf(doc: ReportDoc, rows: number[], months: number) {
  const out: { issue: FormFinding[]; request: FormFinding[] } = { issue: [], request: [] }
  for (const [id, list] of groupBy(doc, rows, "form")) {
    const kind = id === 0 ? null : formKind(doc.names.form[id])
    const hours = median(list.map((i) => doc.cols.hours[i]).filter((h) => h >= 0))
    if (!kind || list.length < ENOUGH || hours == null) continue
    if (kind === "request" && hours > QUICK_HOURS) continue
    out[kind].push({
      id,
      count: list.length,
      perMonth: list.length / months,
      hours,
      repeat: share(doc, list, FLAG.repeat),
      passed: share(doc, list, FLAG.handed),
      team: topOf(doc, list, "team"),
      dept: topOf(doc, list, "dept"),
    })
  }
  for (const list of Object.values(out)) list.sort((a, b) => b.count - a.count)
  return out
}

export interface Habit {
  dept: number
  /** Tekrarın yoğun olduğu konular, çoktan aza. */
  topics: Tally[]
  count: number
  share: number
  people: number
  /** En çok açan üç kişinin payı. */
  top: number
  /** Tekrarların kaçında form yok; formu olanlarda en çok geçen. */
  blank: number
  form: Tally | null
}
/** Aynı kişinin aynı konuya 30 gün dolmadan döndüğü departmanlar; departman bir kez yazılır. */
export function habitsOf(doc: ReportDoc, rows: number[], skip: Skip): Habit[] {
  const out: Habit[] = []
  for (const [dept, list] of groupBy(doc, rows, "dept")) {
    if (skip("dept", dept) || !isTeamed(doc, dept)) continue
    const topics: Tally[] = []
    const again: number[] = []
    let total = 0
    for (const [topic, pair] of groupBy(doc, list, "topic")) {
      const hit = pair.filter((i) => doc.cols.flags[i] & FLAG.repeat)
      if (skip("topic", topic) || pair.length < ENOUGH || hit.length / pair.length < REPEAT_SHARE)
        continue
      topics.push({ id: topic, count: hit.length })
      again.push(...hit)
      total += pair.length
    }
    if (!total) continue
    const people = [...groupBy(doc, again, "person").values()].map((p) => p.length)
    if (people.length < GROUP) continue
    const top = people.sort((a, b) => b - a).slice(0, 3)
    out.push({
      dept,
      topics: topics.sort((a, b) => b.count - a.count),
      count: again.length,
      share: again.length / total,
      people: people.length,
      top: top.reduce((n, c) => n + c, 0) / again.length,
      blank: again.filter((i) => doc.cols.form[i] === 0).length,
      form: topOf(doc, again, "form"),
    })
  }
  return out.sort((a, b) => b.count - a.count).slice(0, FEW)
}

export interface Formless {
  count: number
  share: number
  passed: number
  /** Formu olanların el değiştirme payı. */
  others: number
  dept: Tally | null
}
export function formlessOf(doc: ReportDoc, rows: number[]): Formless {
  const blank = rows.filter((i) => doc.cols.form[i] === 0)
  const rest = rows.filter((i) => doc.cols.form[i] !== 0)
  return {
    count: blank.length,
    share: rows.length ? blank.length / rows.length : 0,
    passed: share(doc, blank, FLAG.handed),
    others: share(doc, rest, FLAG.handed),
    dept: topOf(doc, blank, "dept"),
  }
}

/** `perMonth`: adımın etkilediği talep. Azalacağı söz değil, ne kadar işe dokunduğu. */
export type Advice = { perMonth: number; pick: Pick } & (
  | { key: "guide"; fact: Formless }
  | { key: "train"; fact: Habit }
  | { key: "fix" | "automate"; fact: FormFinding }
)
export interface Roots {
  habits: Habit[]
  issues: FormFinding[]
  requests: FormFinding[]
  formless: Formless
  advice: Advice[]
  /** Dönemin ne kadarı tekrar, sorun ya da otomatikleşebilecek iş (bir talep bir kez sayılır). */
  reach: number
}

export function rootsOf(doc: ReportDoc, rows: number[], months: number, skip: Skip): Roots {
  const habits = habitsOf(doc, rows, skip)
  const { issue, request } = formsOf(doc, rows, months)
  const formless = formlessOf(doc, rows)
  const advice: Advice[] = []
  if (formless.share >= FORMLESS_SHARE && formless.count >= ENOUGH)
    advice.push({
      key: "guide",
      perMonth: formless.count / months,
      pick: { kind: "form", id: 0 },
      fact: formless,
    })
  const habit = habits[0]
  if (habit)
    advice.push({
      key: "train",
      perMonth: habit.count / months,
      pick: {
        kind: "dept",
        id: habit.dept,
        where: { topic: habit.topics.map((x) => x.id), mark: "repeat" },
      },
      fact: habit,
    })
  for (const [key, fact] of [["fix", issue[0]] as const, ["automate", request[0]] as const])
    if (fact)
      advice.push({ key, perMonth: fact.perMonth, pick: { kind: "form", id: fact.id }, fact })
  const issues = issue.slice(0, FEW)
  const requests = request.slice(0, FEW)
  const forms = new Set([...issues.map((f) => f.id), ...requests.map((f) => f.id)])
  const pairs = new Set(habits.flatMap((h) => h.topics.map((x) => h.dept * 16 + x.id)))
  const { cols } = doc
  const touched = rows.filter(
    (i) =>
      forms.has(cols.form[i]) ||
      (cols.flags[i] & FLAG.repeat && pairs.has(cols.dept[i] * 16 + cols.topic[i])),
  )
  return {
    habits,
    issues,
    requests,
    formless,
    reach: rows.length ? touched.length / rows.length : 0,
    advice: advice.sort((a, b) => b.perMonth - a.perMonth),
  }
}

/** Adımın üç cümlesi: sözlük anahtarının sonu. Koşullu olanlar kanıt varsa eklenir. */
export function linesOf({ key, fact }: Advice): { see: string[]; why: string[]; act: string[] } {
  if (key === "guide")
    return {
      see: ["see"],
      why: fact.passed > fact.others * 1.2 ? ["why", "why.passed"] : ["why"],
      act: fact.dept ? ["act", "act.dept"] : ["act"],
    }
  if (key === "train") {
    const blank = fact.blank / fact.count >= 0.4
    const act = [...(blank ? ["act.blank"] : []), ...(fact.form ? ["act.form"] : [])]
    return {
      see: ["see"],
      why: ["why"],
      act: [...act, ...(fact.people > 5 && fact.top >= 0.3 ? ["act.people"] : [])],
    }
  }
  const own = fact.team ? "act.team" : "act"
  if (key === "fix")
    return { see: ["see"], why: ["why"], act: fact.dept ? [own, "act.dept"] : [own] }
  return {
    see: ["see"],
    why: fact.passed >= PASSED_SHARE ? ["why", "why.passed"] : ["why"],
    act: [own],
  }
}
