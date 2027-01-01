// Verinin kendi söylediği değişimler: artan/azalan, yavaşlayan/hızlanan, ani artış,
// eksik alan ve haftalık tahmin. Eşikler sabit; az talepli kalem sinyal vermez.
import { FLAG, OTHER_TOPIC, type ReportDoc } from "./doc"
import type { Column } from "./filters"
import type { Pick } from "./insights"
import type { Range } from "./period"
import { groupBy, median } from "./stats"

const ENOUGH = 15
const FEW = 5
const WEEK = 7

export interface Shift {
  pick: Extract<Pick, { id: number }> & { kind: Column }
  now: number
  before: number
}
type Skip = (kind: Column, id: number) => boolean

/** Adı olmayan ya da bir şey anlatmayan kalemler (boş ad, formsuz, "Diğer") sinyal olmaz. */
export const plain =
  (doc: ReportDoc, hiddenDept: (id: number) => boolean): Skip =>
  (kind, id) =>
    kind === "topic" ? id === OTHER_TOPIC : kind === "dept" ? hiddenDept(id) : !doc.names[kind][id]

/** Adet farkı en büyük olanlar, artan ve azalan. */
export function moversOf(doc: ReportDoc, rows: number[], previous: number[], skip: Skip) {
  const all: Shift[] = []
  for (const kind of ["topic", "dept", "service", "form"] as const) {
    const now = groupBy(doc, rows, kind)
    const old = groupBy(doc, previous, kind)
    for (const id of new Set([...now.keys(), ...old.keys()])) {
      const a = now.get(id)?.length ?? 0
      const b = old.get(id)?.length ?? 0
      if (!skip(kind, id) && Math.abs(a - b) >= FEW)
        all.push({ pick: { kind, id }, now: a, before: b })
    }
  }
  const by = (sign: number) =>
    all
      .filter((s) => sign * (s.now - s.before) > 0)
      .sort((a, b) => sign * (b.now - b.before - (a.now - a.before)))
      .slice(0, FEW)
  return { up: by(1), down: by(-1) }
}

const LONGER = 1.4
/** Çözüm süresi (ortanca) en az 1,4 kat uzayan ve kısalanlar; iki dönemde de yeterli kapanan varsa. */
export function pacesOf(doc: ReportDoc, rows: number[], previous: number[], skip: Skip) {
  const all: Shift[] = []
  const hours = (list: number[] = []) => {
    const done = list.map((i) => doc.cols.hours[i]).filter((h) => h >= 0)
    return done.length >= ENOUGH ? median(done) : null
  }
  for (const kind of ["team", "service", "topic"] as const) {
    const old = groupBy(doc, previous, kind)
    for (const [id, list] of groupBy(doc, rows, kind)) {
      const now = hours(list)
      const before = hours(old.get(id))
      if (now && before && !skip(kind, id)) all.push({ pick: { kind, id }, now, before })
    }
  }
  const ratio = (s: Shift) => s.now / s.before
  return {
    slower: all
      .filter((s) => ratio(s) >= LONGER && s.now >= 1)
      .sort((a, b) => ratio(b) - ratio(a))
      .slice(0, FEW),
    faster: all
      .filter((s) => ratio(s) <= 1 / LONGER && s.before >= 1)
      .sort((a, b) => ratio(a) - ratio(b))
      .slice(0, FEW),
  }
}

const PAST_WEEKS = 8
/** Son yedi günde, önceki sekiz haftanın ortalamasının en az iki katı açılanlar (dönemden bağımsız). */
export function spikesOf(doc: ReportDoc, all: number[], skip: Skip): Shift[] {
  const { cols, today } = doc
  const last = all.filter((i) => today - cols.day[i] < WEEK)
  const past = all.filter((i) => {
    const age = today - cols.day[i]
    return age >= WEEK && age < WEEK * (PAST_WEEKS + 1)
  })
  const out: Shift[] = []
  for (const kind of ["service", "form", "dept", "topic"] as const) {
    const old = groupBy(doc, past, kind)
    for (const [id, list] of groupBy(doc, last, kind)) {
      const range = { from: today - WEEK + 1, to: today }
      const before = (old.get(id)?.length ?? 0) / PAST_WEEKS
      if (!skip(kind, id) && list.length >= FEW && list.length >= before * 2)
        out.push({ pick: { kind, id, range }, now: list.length, before })
    }
  }
  return out.sort((a, b) => b.now - b.before - (a.now - a.before)).slice(0, FEW)
}

export const GAP_KEYS = ["form", "service", "country", "agent", "vote"] as const
/** Raporun doğruluğunu etkileyen boş alanlar: hangi pay boş (0-1). `agent` yalnız açık taleplerde. */
export function gapsOf(doc: ReportDoc, rows: number[], all: number[]) {
  const { cols, names } = doc
  const open = all.filter((i) => cols.flags[i] & FLAG.open)
  const closed = rows.filter((i) => cols.hours[i] >= 0)
  const part = (list: number[], empty: (i: number) => boolean) =>
    list.length ? list.filter(empty).length / list.length : 0
  return {
    form: part(rows, (i) => cols.form[i] === 0),
    service: part(rows, (i) => !names.service[cols.service[i]]),
    country: part(rows, (i) => !names.country[cols.country[i]]),
    agent: part(open, (i) => !names.agent[cols.agent[i]]),
    vote: part(closed, (i) => !(cols.flags[i] & (FLAG.happy | FLAG.unhappy))),
  }
}

const WEEKS = 12
const AHEAD = 4
export interface Weeks {
  /** Son on iki tam hafta (her biri bugünden geriye yedi gün). */
  past: { from: number; count: number; high: boolean }[]
  /** Sonraki dört haftanın beklenen adedi ve payı (± bir standart sapma). */
  next: { from: number; count: number }[]
  spread: number
}

const UNUSUAL = 1.5
/** Haftalık seyir ve tahmin: son on iki haftanın doğrusal eğilimi. Geçmiş kısaysa tahmin yok. */
export function weeksOf(doc: ReportDoc, all: number[]): Weeks {
  const { cols, today } = doc
  const first = today - WEEKS * WEEK + 1
  const counts = new Array<number>(WEEKS).fill(0)
  for (const i of all) if (cols.day[i] >= first) counts[Math.floor((cols.day[i] - first) / WEEK)]++
  const midX = (WEEKS - 1) / 2
  const midY = counts.reduce((n, c) => n + c, 0) / WEEKS
  const usual = Math.sqrt(counts.reduce((n, c) => n + (c - midY) ** 2, 0) / WEEKS)
  // Olağan dışı yoğun hafta: ortalamanın 1,5 standart sapma üstü.
  const past = counts.map((count, w) => ({
    from: first + w * WEEK,
    count,
    high: usual > 0 && count > midY + UNUSUAL * usual,
  }))
  if (first < 0) return { past, next: [], spread: 0 }
  const slope =
    counts.reduce((n, c, x) => n + (x - midX) * (c - midY), 0) /
    counts.reduce((n, _, x) => n + (x - midX) ** 2, 0)
  const at = (x: number) => midY + slope * (x - midX)
  const spread = Math.sqrt(counts.reduce((n, c, x) => n + (c - at(x)) ** 2, 0) / (WEEKS - 2))
  const next = Array.from({ length: AHEAD }, (_, k) => ({
    from: today + 1 + k * WEEK,
    count: Math.max(0, at(WEEKS + k)),
  }))
  return { past, next, spread }
}

/** Dönem içinde biriken talep: gün gün toplam. */
export function runningOf(doc: ReportDoc, rows: number[], range: Range): number[] {
  const out = new Array<number>(range.to - range.from + 1).fill(0)
  for (const i of rows) out[doc.cols.day[i] - range.from]++
  for (let d = 1; d < out.length; d++) out[d] += out[d - 1]
  return out
}
