import { ERROR_KEYS, FLAG, type ReportDoc } from "./doc"
import { bucketOf, SPEED_KEYS, type Column } from "./filters"
import { monthOf } from "./period"
import type { Pick as Picked } from "./insights"
import { groupBy, OLD_DAYS, RANKABLE, statOf } from "./stats"

/** Memnuniyet bu kadar oy olmadan yazılmaz: iki oyun ikisi olumlu diye "%100" yanıltır. */
const ENOUGH_VOTES = 10

export interface CompareRow {
  id: number
  count: number
  before: number | null
  hours: number | null
  slow: number | null
  handed: number | null
  happy: number | null
}
export type CompareKey = Exclude<keyof CompareRow, "id" | "before">

/** Karşılaştırma tablosu: her kalem için adet ve dört ölçü. Az talepli kalemde oran yazılmaz. */
export function compareOf(
  doc: ReportDoc,
  rows: number[],
  previous: number[] | null,
  column: Column,
  skip: (id: number) => boolean = () => false,
): CompareRow[] {
  const old = previous && groupBy(doc, previous, column)
  const out: CompareRow[] = []
  for (const [id, list] of groupBy(doc, rows, column)) {
    if (skip(id)) continue
    const s = statOf(doc, list)
    const enough = list.length >= RANKABLE
    out.push({
      id,
      count: list.length,
      before: old ? (old.get(id)?.length ?? 0) : null,
      hours: enough ? s.hours : null,
      slow: enough ? s.slow : null,
      handed: enough ? s.handed : null,
      happy: s.votes.happy + s.votes.unhappy >= ENOUGH_VOTES ? s.happy : null,
    })
  }
  return out.sort((a, b) => b.count - a.count || a.id - b.id)
}

/** Sıralama: önce dikkat isteyen (çok talep, uzun süre, düşük memnuniyet); değeri olmayan sonda. */
export function sortCompare(rows: CompareRow[], key: CompareKey, flip = false): CompareRow[] {
  const up = (key === "happy" ? 1 : -1) * (flip ? -1 : 1)
  return [...rows].sort((a, b) => {
    const x = a[key]
    const y = b[key]
    if (x == null || y == null) return (x == null ? 1 : 0) - (y == null ? 1 : 0)
    return up * (x - y) || b.count - a.count
  })
}

export interface HeatRow {
  id: number
  values: number[]
}

/** Kalem × ay: son `months` ayın adetleri, en çok talebi olan `limit` kalem. */
export function heatOf(
  doc: ReportDoc,
  rows: number[],
  ids: number[],
  column: Column,
  months: number,
): HeatRow[] {
  const last = monthOf(doc.base, doc.today)
  const first = Math.max(0, last - months + 1)
  const table = new Map(ids.map((id) => [id, new Array<number>(last - first + 1).fill(0)]))
  for (const i of rows) {
    const m = monthOf(doc.base, doc.cols.day[i]) - first
    const line = m >= 0 ? table.get(doc.cols[column][i]) : undefined
    if (line) line[m]++
  }
  return ids.map((id) => ({ id, values: table.get(id) as number[] }))
}

/** Kapananlar süre dilimlerine göre. */
export function speedOf(doc: ReportDoc, rows: number[]): number[] {
  const out = SPEED_KEYS.map(() => 0)
  for (const i of rows) {
    const k = bucketOf.speed(doc, i)
    if (k >= 0) out[k]++
  }
  return out
}

/** Haftanın günlerine göre adet, pazartesiden. */
export function weekdaysOf(doc: ReportDoc, rows: number[]): number[] {
  const out = new Array<number>(7).fill(0)
  for (const i of rows) out[bucketOf.weekday(doc, i)]++
  return out
}

/** En uzun süredir açık duranlar, eskiden yeniye. */
export const oldestOpen = (doc: ReportDoc, rows: number[], limit: number): number[] =>
  rows
    .filter((i) => doc.cols.flags[i] & FLAG.open)
    .sort((a, b) => doc.cols.day[a] - doc.cols.day[b])
    .slice(0, limit)

/** Her ERP hata türü: dönemde kaç, önce kaç ve ay ay seyri. Hiç görülmeyen tür yazılmaz. */
export function errorsOf(
  doc: ReportDoc,
  all: number[],
  rows: number[],
  previous: number[] | null,
): { id: number; count: number; before: number | null; months: number[] }[] {
  const hit = (list: number[], bit: number) => list.filter((i) => (doc.cols.errors[i] >> bit) & 1)
  return ERROR_KEYS.map((_, id) => {
    const months = new Array<number>(monthOf(doc.base, doc.today) + 1).fill(0)
    for (const i of hit(all, id)) months[monthOf(doc.base, doc.cols.day[i])]++
    return {
      id,
      count: hit(rows, id).length,
      before: previous && hit(previous, id).length,
      months,
    }
  })
    .filter((e) => e.months.some(Boolean))
    .sort((a, b) => b.count - a.count)
}

export interface OpenRow {
  id: number
  open: number
  old: number
}
/** Şu an açık işler bir sütuna göre: önce eskisi çok olan. */
export function openBy(doc: ReportDoc, all: number[], column: Column): OpenRow[] {
  const open = all.filter((i) => doc.cols.flags[i] & FLAG.open)
  const isOld = (i: number) => doc.today - doc.cols.day[i] > OLD_DAYS
  return [...groupBy(doc, open, column)]
    .map(([id, list]) => ({ id, open: list.length, old: list.filter(isOld).length }))
    .sort((a, b) => b.old - a.old || b.open - a.open)
}

/** Müdürlerin izlediği eğitim ekibi: dönemde, önce ve ay ay. */
export function crewOf(doc: ReportDoc, all: number[], rows: number[], previous: number[] | null) {
  const crew = new Set(doc.crew)
  const mine = (list: number[]) => list.filter((i) => crew.has(doc.cols.person[i]))
  const months = new Array<number>(monthOf(doc.base, doc.today) + 1).fill(0)
  for (const i of mine(all)) months[monthOf(doc.base, doc.cols.day[i])]++
  return { count: mine(rows).length, before: previous && mine(previous).length, months }
}

const FAR = 1.5
const HAPPY_GAP = 0.02
/** Hücrenin rengi: genelden belirgin kötü (1,5 kat) ya da iyi. Memnuniyette iki puan fark. */
export function toneOf(
  key: CompareKey,
  value: number | null,
  overall: Pick<CompareRow, "hours" | "slow" | "handed" | "happy">,
): "watch" | "good" | undefined {
  if (key === "count" || value == null) return undefined
  const base = overall[key]
  if (base == null) return undefined
  if (key === "happy")
    return value < base - HAPPY_GAP ? "watch" : value > base + HAPPY_GAP ? "good" : undefined
  return value >= base * FAR ? "watch" : value <= base / FAR ? "good" : undefined
}

/** Takip edilen başlıkta az olan iyidir. */
export const trendTone = ({ count, before }: { count: number; before: number | null }) =>
  before == null || count === before ? "calm" : count < before ? "good" : "watch"

/** Eğitim alan ekibin talepleri, tek küme olarak. */
export const crewPick = (doc: ReportDoc, t: (key: string) => string): Picked => ({
  kind: "set",
  id: "crew",
  label: t("tibotReport.progress.crew"),
  where: { person: doc.crew },
})
