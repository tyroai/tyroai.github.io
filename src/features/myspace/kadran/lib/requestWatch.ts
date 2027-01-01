
export interface WatchRecord {
  kind: "leave" | "expense" | "advance"
  id: string
  statusKind: string
  date?: string | Date | null
}

export interface WatchEntry {
  k: string
  since: number | null
  at: number
  news?: boolean
}

export type WatchStore = Record<string, WatchEntry>

export interface StatusChange {
  key: string
  record: WatchRecord
  to: "approved" | "rejected" | "returned"
  at: number
}

const OPEN = new Set(["pending", "returned"])
const NEWS = new Set(["approved", "completed", "rejected", "returned"])
export const NEWS_DAYS = 3
export const WAIT_WORKDAYS = 3

export const watchKey = (r: WatchRecord) => `${r.kind}:${r.id}`

export function workdaysBetween(from: number, to: number): number {
  if (!(to > from)) return 0
  const d = new Date(from)
  d.setHours(0, 0, 0, 0)
  const end = new Date(to)
  end.setHours(0, 0, 0, 0)
  let n = 0
  while (d < end) {
    d.setDate(d.getDate() + 1)
    const w = d.getDay()
    if (w !== 0 && w !== 6) n += 1
  }
  return n
}

export function diffStatuses(
  prev: WatchStore,
  records: readonly WatchRecord[],
  now: number,
): { store: WatchStore; news: StatusChange[] } {
  const store: WatchStore = { ...prev }
  const news: StatusChange[] = []
  for (const r of records) {
    if (!r?.id) continue
    const key = watchKey(r)
    const k = r.statusKind || "other"
    const old = prev[key]
    const advanceDate = r.kind === "advance" && r.date ? new Date(r.date).getTime() : NaN
    if (!old) {
      const since = k === "pending" ? (Number.isFinite(advanceDate) ? advanceDate : now) : null
      store[key] = { k, since, at: now }
      continue
    }
    if (old.k === k) continue
    const isNews = OPEN.has(old.k) && NEWS.has(k)
    store[key] = { k, since: k === "pending" ? (old.since ?? now) : null, at: now, news: isNews }
    if (isNews)
      news.push({
        key,
        record: r,
        to: k === "completed" ? "approved" : (k as StatusChange["to"]),
        at: now,
      })
  }
  return { store, news }
}

export function freshNews(
  store: WatchStore,
  records: readonly WatchRecord[],
  seen: ReadonlySet<string>,
  now: number,
): StatusChange[] {
  const out: StatusChange[] = []
  for (const r of records) {
    const key = watchKey(r)
    const e = store[key]
    if (!e?.news || !NEWS.has(e.k) || now - e.at > NEWS_DAYS * 86_400_000) continue
    const to = e.k === "completed" ? "approved" : (e.k as StatusChange["to"])
    if (seen.has(`st:${key}:${to}`)) continue
    out.push({ key, record: r, to, at: e.at })
  }
  return out.sort((a, b) => b.at - a.at)
}

export function longWaiting(
  store: WatchStore,
  records: readonly WatchRecord[],
  now: number,
): WatchRecord[] {
  return records
    .filter((r) => {
      const e = store[watchKey(r)]
      return e?.k === "pending" && e.since != null && workdaysBetween(e.since, now) >= WAIT_WORKDAYS
    })
    .sort((a, b) => (store[watchKey(a)].since ?? 0) - (store[watchKey(b)].since ?? 0))
}
