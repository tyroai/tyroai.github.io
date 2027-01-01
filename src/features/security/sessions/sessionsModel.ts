import { fold } from "@/lib/fold"

/**
 * Güvenlik › Oturumlar — saf mantık: görevlinin satırı (`api/lib/tyroSessions.js › rowOf`),
 * filtre, kişiye göre gruplama, özet ve süre biçimi. Bileşenler yalnız çizer.
 */

export interface SessionRow {
  id: string
  app: string | null
  email: string | null
  name: string | null
  startedOn: string | null
  lastSeenOn: string | null
  active: number
  visible: number
  pageviews: number
  entry: string | null
  last: string | null
  pages: Record<string, number> | null
  login: "new" | "cached" | null
  end: "closed" | "logout" | null
  pings: number
  build: string | null
  browser: string | null
  device: "desktop" | "mobile" | "tablet" | null
  pwa: boolean
  lang: string | null
}

export interface PersonGroup {
  key: string
  name: string | null
  email: string | null
  sessions: SessionRow[]
  active: number
  visible: number
  lastSeenOn: string | null
  /** Uygulama → etkin saniye, çoktan aza. */
  apps: [string, number][]
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0)
const str = (v: unknown) => (typeof v === "string" && v ? v : null)

/** Görevliden gelen satır; eksik ya da bozuk alan boş sayılır. */
export function toRow(raw: Record<string, unknown>): SessionRow {
  const pages =
    raw.pages && typeof raw.pages === "object" ? (raw.pages as Record<string, number>) : null
  const login = raw.login === "new" || raw.login === "cached" ? raw.login : null
  const end = raw.end === "closed" || raw.end === "logout" ? raw.end : null
  const device =
    raw.device === "desktop" || raw.device === "mobile" || raw.device === "tablet"
      ? raw.device
      : null
  return {
    id: String(raw.id ?? ""),
    app: str(raw.app),
    email: str(raw.email),
    name: str(raw.name),
    startedOn: str(raw.startedOn),
    lastSeenOn: str(raw.lastSeenOn),
    active: num(raw.active),
    visible: Math.max(num(raw.visible), num(raw.active)),
    pageviews: num(raw.pageviews),
    entry: str(raw.entry),
    last: str(raw.last),
    pages,
    login,
    end,
    pings: num(raw.pings),
    build: str(raw.build),
    browser: str(raw.browser),
    device,
    pwa: raw.pwa === true,
    lang: str(raw.lang),
  }
}

/** Listede geçen uygulamalar, en çok oturumu olan önce. */
export function appsOf(rows: SessionRow[]): string[] {
  const count = new Map<string, number>()
  for (const r of rows) if (r.app) count.set(r.app, (count.get(r.app) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([a]) => a)
}

export function filterRows(
  rows: SessionRow[],
  { app, query }: { app: string; query: string },
): SessionRow[] {
  const q = fold(query)
  return rows.filter(
    (r) =>
      (app === "all" || r.app === app) &&
      (!q ||
        [r.name, r.email, r.app, r.last, r.entry].some((v) => (v ? fold(v).includes(q) : false))),
  )
}

const later = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b)

/** Kişi başına: oturumlar, toplam süreler, son görülme; en çok etkin olan önce. */
export function groupByPerson(rows: SessionRow[]): PersonGroup[] {
  const map = new Map<string, PersonGroup & { appMap: Map<string, number> }>()
  for (const r of rows) {
    const key = (r.email ?? r.name ?? r.id).toLowerCase()
    let g = map.get(key)
    if (!g) {
      g = {
        key,
        name: r.name,
        email: r.email,
        sessions: [],
        active: 0,
        visible: 0,
        lastSeenOn: null,
        apps: [],
        appMap: new Map(),
      }
      map.set(key, g)
    }
    g.sessions.push(r)
    g.active += r.active
    g.visible += r.visible
    g.lastSeenOn = later(g.lastSeenOn, r.lastSeenOn)
    g.name ??= r.name
    if (r.app) g.appMap.set(r.app, (g.appMap.get(r.app) ?? 0) + r.active)
  }
  return [...map.values()]
    .map(({ appMap, ...g }) => ({ ...g, apps: [...appMap].sort((a, b) => b[1] - a[1]) }))
    .sort((a, b) => b.active - a.active || (b.lastSeenOn ?? "").localeCompare(a.lastSeenOn ?? ""))
}

export function summaryOf(rows: SessionRow[]) {
  const people = new Set(rows.map((r) => (r.email ?? r.name ?? r.id).toLowerCase()))
  return {
    sessions: rows.length,
    people: people.size,
    active: rows.reduce((s, r) => s + r.active, 0),
  }
}

/** Saniye → { h, m } (dakikaya yuvarlanır); bir dakikadan azı { h: 0, m: 0, under: true }. */
export function durationParts(seconds: number) {
  const total = Math.round(num(seconds) / 60)
  return { h: Math.floor(total / 60), m: total % 60, under: num(seconds) > 0 && total === 0 }
}

type Translate = (key: string, vars?: Record<string, string | number>) => string

/** "1 sa 5 dk" · "12 dk" · "1 dk'dan az" — sözlükten. */
export function formatDuration(seconds: number, t: Translate): string {
  const { h, m, under } = durationParts(seconds)
  if (under) return t("security.sessions.dur.lt1")
  return h ? t("security.sessions.dur.hm", { h, m }) : t("security.sessions.dur.m", { m })
}

/** Sayfa süreleri, çoktan aza. */
export function pagesOf(row: SessionRow): [string, number][] {
  return Object.entries(row.pages ?? {})
    .filter(([, s]) => num(s) > 0)
    .sort((a, b) => b[1] - a[1])
}
