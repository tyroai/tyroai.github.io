import { ERROR_KEYS, FLAG, type ReportDoc } from "./doc"
import { isSlow, SLOW_DAYS, type Column, type Dimension } from "./filters"
import { monthOf, monthStart } from "./period"

export { OLD_DAYS } from "./filters"

export function median(values: number[]): number | null {
  if (!values.length) return null
  const s = [...values].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export interface Stat {
  count: number
  people: number
  /** Kapananların yarısının bittiği süre (saat). */
  hours: number | null
  slow: number | null
  reopened: number | null
  handed: number | null
  repeat: number | null
  happy: number | null
  /** Yorum bırakanların kapananlara oranı. */
  voices: number | null
  /** Oy verenler: memnun olan ve olmayan. */
  votes: { happy: number; unhappy: number }
}

const share = (a: number, b: number) => (b ? a / b : null)

export function statOf(doc: ReportDoc, rows: number[]): Stat {
  const { cols, today } = doc
  const has = (bit: number) => rows.reduce((n, i) => n + (cols.flags[i] & bit ? 1 : 0), 0)
  const hours = rows.map((i) => cols.hours[i]).filter((h) => h >= 0)
  // Üç günü dolmamış talep "uzun sürdü" ya da "sürmedi" sayılamaz; açık kalan üç günü geçtiyse sayılır.
  const ripe = rows.filter((i) => today - cols.day[i] >= SLOW_DAYS)
  const slow = ripe.filter((i) => isSlow(doc, i)).length
  const happy = has(FLAG.happy)
  const unhappy = has(FLAG.unhappy)
  const voices = happy + unhappy
  return {
    count: rows.length,
    people: new Set(rows.map((i) => cols.person[i])).size,
    hours: median(hours),
    slow: share(slow, ripe.length),
    reopened: share(has(FLAG.reopened), rows.length),
    handed: share(has(FLAG.handed), rows.length),
    repeat: share(has(FLAG.repeat), rows.length),
    happy: share(happy, voices),
    voices: share(voices, hours.length),
    votes: { happy, unhappy },
  }
}

export interface Ranked {
  id: number
  count: number
  before: number | null
}

/** Bir boyutun değerleri, çoktan aza; `previous` verilirse aynı değerin eski adedi. */
export function rank(
  doc: ReportDoc,
  rows: number[],
  previous: number[] | null,
  column: Dimension,
  skip: (id: number) => boolean = () => false,
): Ranked[] {
  const count = (list: number[]) => {
    const m = new Map<number, number>()
    const add = (id: number) => m.set(id, (m.get(id) ?? 0) + 1)
    for (const i of list)
      if (column !== "error") add(doc.cols[column][i])
      else ERROR_KEYS.forEach((_, bit) => (doc.cols.errors[i] >> bit) & 1 && add(bit))
    return m
  }
  const now = count(rows)
  const old = previous && count(previous)
  return [...now]
    .filter(([id]) => !skip(id))
    .map(([id, n]) => ({ id, count: n, before: old ? (old.get(id) ?? 0) : null }))
    .sort((a, b) => b.count - a.count || a.id - b.id)
}

/** Günün sonunda açık duran iş: o güne kadar açılmış, o gün hâlâ kapanmamış. */
export function backlogAt(doc: ReportDoc, rows: number[], day: number, olderThan = -1): number {
  const { cols } = doc
  return rows.reduce((n, i) => {
    const age = day - cols.day[i]
    if (age < 0 || age <= olderThan) return n
    const closed = cols.done[i] >= 0 && cols.done[i] <= day
    return n + (closed ? 0 : 1)
  }, 0)
}

export type Metric = "demand" | "speed" | "slow" | "backlog" | "handed" | "reopened" | "happy"

/** Belgenin her ayı için ölçü; hesaplanamayan ay `null`. */
export function monthly(doc: ReportDoc, rows: number[], metric: Metric): (number | null)[] {
  const { base, today } = doc
  const months = monthOf(base, today) + 1
  if (metric === "backlog")
    return Array.from({ length: months }, (_, m) =>
      backlogAt(doc, rows, Math.min(today, monthStart(base, m + 1) - 1)),
    )
  const buckets: number[][] = Array.from({ length: months }, () => [])
  for (const i of rows) buckets[monthOf(base, doc.cols.day[i])].push(i)
  return buckets.map((b) => {
    if (metric === "demand") return b.length
    const s = statOf(doc, b)
    return metric === "speed" ? s.hours : s[metric]
  })
}

/** Göreli değişim; eski değer yoksa `null`. */
export const change = (now: number | null, before: number | null | undefined): number | null =>
  now == null || !before ? null : (now - before) / before

/** Bu kadar talebi olmayan ekip ya da konu, oranla sıralanmaz: üç talebin biri "%33" demek değil. */
export const RANKABLE = 15

/** Satırları bir sütuna göre ayırır. */
export function groupBy(doc: ReportDoc, rows: number[], column: Column): Map<number, number[]> {
  const groups = new Map<number, number[]>()
  for (const i of rows) {
    const id = doc.cols[column][i]
    const list = groups.get(id)
    if (list) list.push(i)
    else groups.set(id, [i])
  }
  return groups
}

/** Ekip ya da konuların bir ölçüye göre sırası, en kötüden iyiye. */
export function rankBy(
  doc: ReportDoc,
  rows: number[],
  column: "team" | "topic",
  metric: Exclude<Metric, "demand" | "backlog">,
): { id: number; value: number }[] {
  const out: { id: number; value: number }[] = []
  for (const [id, list] of groupBy(doc, rows, column)) {
    if (list.length < RANKABLE || (column === "team" && !doc.names.team[id])) continue
    const s = statOf(doc, list)
    const value = metric === "speed" ? s.hours : s[metric]
    if (value != null) out.push({ id, value })
  }
  const up = metric === "happy" ? 1 : -1
  return out.sort((a, b) => up * (a.value - b.value))
}
