/**
 * Self Servis taleplerinin durum izleyicisi (saf): son görülen durumla yenisini karşılaştırır.
 * ERP "ne zaman değişti" ve izinde "ne zaman gönderildi" bilgisini vermez; uygulama bunu kendisi
 * tutar (`tyro-ss-watch-v1`, kişisel). İlk görüşte haber verilmez (taban); onaydan (ya da iadeden)
 * onaya, rete, iadeye geçiş haberdir. Onayda kalış süresi ilk "onayda" görüşten (avansta talep
 * tarihinden) sayılır.
 */

export interface WatchRecord {
  kind: "leave" | "expense" | "advance"
  id: string
  statusKind: string
  date?: string | Date | null
}

export interface WatchEntry {
  k: string // son durum
  since: number | null // onayda ilk görülme (ms)
  at: number // son değişim (ms)
  news?: boolean // son değişim haber mi (taban okuması değil)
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
/** Haber bu kadar gün notta kalır (görülmese de). */
export const NEWS_DAYS = 3
/** Onayda bu kadar iş günü kalınca not. */
export const WAIT_WORKDAYS = 3

export const watchKey = (r: WatchRecord) => `${r.kind}:${r.id}`

/** İki an arasındaki iş günü (hafta sonu sayılmaz; resmî tatil bilinmiyor). */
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

/** Yeni kayıtlar → güncel depo ve bu okumada doğan haberler. */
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

/** Notta kalan haberler: son değişimi NEWS_DAYS içinde olan ve görülmemiş değişimler. */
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

/** WAIT_WORKDAYS iş gününden uzun süredir onayda bekleyen talepler (en eskisi önce). */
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
