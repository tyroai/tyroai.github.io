import { ERROR_KEYS, FLAG, type NameKey, type ReportDoc } from "./doc"
import type { Range } from "./period"

export type Column = NameKey | "topic"
export type Dimension = Column | "error"
export type Status = "open" | "closed"
export type Mark = "old" | "slow" | "handed" | "reopened" | "repeat" | "unhappy"
export const STATUSES: Status[] = ["open", "closed"]
export const MARKS: Mark[] = ["old", "slow", "handed", "reopened", "repeat", "unhappy"]
export const DIMENSIONS: Dimension[] = [
  "dept",
  "topic",
  "team",
  "service",
  "form",
  "country",
  "company",
  "person",
  "agent",
  "error",
]
const SPEEDS = [1, 24, 72, 168, Infinity]
export const SPEED_KEYS = ["hour", "day", "three", "week", "longer"] as const
export type Bucket = "speed" | "weekday"
export const BUCKETS: Bucket[] = ["speed", "weekday"]
export const bucketOf: Record<Bucket, (doc: ReportDoc, i: number) => number> = {
  speed: ({ cols }, i) =>
    cols.hours[i] < 0 ? -1 : SPEEDS.findIndex((max) => cols.hours[i] <= max),
  weekday: ({ base, cols }, i) =>
    (cols.day[i] + ((new Date(`${base}T00:00:00Z`).getUTCDay() + 6) % 7)) % 7,
}
export type Filters = Record<Dimension | Bucket, number[]> & {
  it: boolean
  status: Status[]
  mark: Mark[]
}
export type Group = keyof Filters

export const NO_FILTER: Filters = {
  it: false,
  status: [],
  mark: [],
  dept: [],
  topic: [],
  team: [],
  form: [],
  person: [],
  service: [],
  agent: [],
  country: [],
  company: [],
  error: [],
  speed: [],
  weekday: [],
}

export const SLOW_HOURS = 72
export const SLOW_DAYS = SLOW_HOURS / 24
export const isSlow = ({ cols, today }: ReportDoc, i: number) =>
  cols.hours[i] < 0 ? today - cols.day[i] >= SLOW_DAYS : cols.hours[i] > SLOW_HOURS

export const OLD_DAYS = 30
const hasMark = (doc: ReportDoc, i: number, mark: Mark) => {
  if (mark === "slow") return isSlow(doc, i)
  if (mark === "old") return isOpen(doc, i) && doc.today - doc.cols.day[i] > OLD_DAYS
  return (doc.cols.flags[i] & FLAG[mark]) > 0
}

const hasError = (doc: ReportDoc, i: number, ids: number[]) =>
  ids.some((bit) => (doc.cols.errors[i] >> bit) & 1)
const isOpen = (doc: ReportDoc, i: number) => (doc.cols.flags[i] & FLAG.open) > 0

type Test = [group: Group, pass: (i: number) => boolean]

function testsOf(doc: ReportDoc, f: Filters): Test[] {
  const tests: Test[] = []
  if (!f.it) {
    const it = new Set(doc.itDepts)
    tests.push(["it", (i) => !it.has(doc.cols.dept[i])])
  }
  for (const key of DIMENSIONS) {
    if (!f[key].length) continue
    if (key === "error") {
      tests.push([key, (i) => hasError(doc, i, f.error)])
      continue
    }
    const ids = new Set(f[key])
    tests.push([key, (i) => ids.has(doc.cols[key][i])])
  }
  for (const key of BUCKETS)
    if (f[key].length) tests.push([key, (i) => f[key].includes(bucketOf[key](doc, i))])
  if (f.status.length === 1)
    tests.push(["status", (i) => isOpen(doc, i) === (f.status[0] === "open")])
  if (f.mark.length) tests.push(["mark", (i) => f.mark.some((m) => hasMark(doc, i, m))])
  return tests
}

export const isPerson = (key: string) => key === "person" || key === "agent"

export const dimensionOf = (key: string) => DIMENSIONS.find((d) => d === key) ?? null

export type Where = Partial<Record<Dimension | Bucket, number | readonly number[]>> & {
  mark?: Mark
  status?: Status
}
export function patchOf(where: Where): Partial<Filters> {
  const out: Partial<Filters> = {}
  for (const key of [...DIMENSIONS, ...BUCKETS]) {
    const v = where[key]
    if (v != null) out[key] = typeof v === "number" ? [v] : [...v]
  }
  if (where.mark) out.mark = [where.mark]
  if (where.status) out.status = [where.status]
  return out
}

export function matching(doc: ReportDoc, where: Where): (i: number) => boolean {
  const tests = testsOf(doc, { ...NO_FILTER, it: true, ...patchOf(where) })
  return (i) => tests.every(([, pass]) => pass(i))
}

export function rowsOf(
  doc: ReportDoc,
  range: Range | null,
  filters: Filters,
  where: Where = {},
): number[] {
  const { cols } = doc
  const tests = [...testsOf(doc, filters).map(([, pass]) => pass), matching(doc, where)]
  const out: number[] = []
  for (let i = 0; i < cols.day.length; i++) {
    if (range && (cols.day[i] < range.from || cols.day[i] > range.to)) continue
    if (tests.every((pass) => pass(i))) out.push(i)
  }
  return out
}

export interface Facets {
  total: number
  counts: Record<Dimension | Bucket, Map<number, number>> & {
    status: Map<Status, number>
    mark: Map<Mark, number>
  }
}

export function facetsOf(doc: ReportDoc, range: Range, filters: Filters): Facets {
  const { cols } = doc
  const tests = testsOf(doc, filters)
  const counts: Facets["counts"] = {
    dept: new Map(),
    topic: new Map(),
    team: new Map(),
    form: new Map(),
    person: new Map(),
    service: new Map(),
    agent: new Map(),
    country: new Map(),
    company: new Map(),
    error: new Map(),
    speed: new Map(),
    weekday: new Map(),
    status: new Map(),
    mark: new Map(),
  }
  const add = <K>(map: Map<K, number>, key: K) => map.set(key, (map.get(key) ?? 0) + 1)
  let total = 0
  for (let i = 0; i < cols.day.length; i++) {
    if (cols.day[i] < range.from || cols.day[i] > range.to) continue
    let miss: Group | null = null
    let missed = 0
    for (const [group, pass] of tests) {
      if (pass(i)) continue
      miss = group
      if (++missed > 1) break
    }
    if (missed > 1) continue
    if (!missed) total++
    const counted = (group: Group) => !missed || miss === group
    for (const key of DIMENSIONS) {
      if (!counted(key)) continue
      if (key !== "error") add(counts[key], cols[key][i])
      else ERROR_KEYS.forEach((_, bit) => hasError(doc, i, [bit]) && add(counts.error, bit))
    }
    for (const key of BUCKETS) if (counted(key)) add(counts[key], bucketOf[key](doc, i))
    if (counted("status")) add(counts.status, isOpen(doc, i) ? "open" : "closed")
    if (counted("mark")) for (const m of MARKS) if (hasMark(doc, i, m)) add(counts.mark, m)
  }
  return { total, counts }
}

export const activeCount = (f: Filters) =>
  (f.it ? 1 : 0) +
  f.status.length +
  f.mark.length +
  [...DIMENSIONS, ...BUCKETS].reduce((n, key) => n + f[key].length, 0)

export function toggle<G extends Exclude<Group, "it">>(
  f: Filters,
  group: G,
  id: Filters[G][number],
): Filters {
  const list = f[group] as (typeof id)[]
  return { ...f, [group]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] }
}
