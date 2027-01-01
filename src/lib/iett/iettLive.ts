
export type RouteStop = { code: string; name: string; lat: number; lon: number }
export type Dir = "D" | "G"
export type Route = {
  dirs: Record<Dir, RouteStop[]>
  lines?: Partial<Record<Dir, [number, number][]>>
}
export type Bus = { bus: string; lat: number; lon: number; dir: Dir; near: string; at: string }
export type ScheduleTable = { from: string; I: string[]; C: string[]; P: string[] }

const norm = (s: string | null | undefined) =>
  String(s ?? "")
    .toLocaleUpperCase("tr")
    .replace(/\s+/g, " ")
    .trim()

export function locateStop(
  route: Route | undefined,
  stopCode: string,
  name?: string | null,
  towards?: string | null,
) {
  if (!route) return null
  const found: { dir: Dir; index: number; stops: RouteStop[] }[] = []
  for (const dir of ["D", "G"] as Dir[]) {
    const stops = route.dirs?.[dir] ?? []
    const byCode = stops.findIndex((s) => s.code && s.code === stopCode)
    if (byCode >= 0) return { dir, index: byCode, stops }
    const byName = name ? stops.findIndex((s) => norm(s.name) === norm(name)) : -1
    if (byName >= 0) found.push({ dir, index: byName, stops })
  }
  if (found.length < 2 || !towards) return found[0] ?? null
  const t = norm(towards)
  return found.find((f) => norm(f.stops[f.stops.length - 1]?.name).includes(t)) ?? found[0]
}

export function nextBus(
  route: Route | undefined,
  buses: Bus[] | undefined,
  stopCode: string,
  name?: string | null,
  towards?: string | null,
) {
  const at = locateStop(route, stopCode, name, towards)
  if (!at || !buses?.length) return null
  let best: { bus: Bus; index: number } | null = null
  for (const b of buses) {
    if (b.dir !== at.dir) continue
    const i = at.stops.findIndex((s) => s.code === b.near)
    if (i < 0 || i > at.index) continue
    if (!best || i > best.index) best = { bus: b, index: i }
  }
  if (!best) return null
  return {
    ...best.bus,
    stopsAway: at.index - best.index,
    nearName: at.stops[best.index].name,
    path: [
      [best.bus.lon, best.bus.lat],
      ...at.stops.slice(best.index + 1, at.index + 1).map((s) => [s.lon, s.lat]),
    ] as [number, number][],
  }
}

export function stripOf(
  route: Route | undefined,
  stopCode: string,
  busIndexFromStop: number | null,
  before = 3,
  after = 1,
  name?: string | null,
  towards?: string | null,
) {
  const at = locateStop(route, stopCode, name, towards)
  if (!at) return null
  const from = Math.max(0, at.index - before)
  const items = at.stops.slice(from, at.index + after + 1).map((s, i) => ({
    name: s.name,
    me: from + i === at.index,
  }))
  const mine = at.index - from
  const bus = busIndexFromStop == null ? null : mine - busIndexFromStop
  return { items, bus: bus != null && bus >= 0 ? bus : null }
}

export function dayTypeOf(ms: number): "I" | "C" | "P" {
  const wd = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Istanbul",
    weekday: "short",
  }).format(ms)
  return wd === "Sat" ? "C" : wd === "Sun" ? "P" : "I"
}

const hm = (ms: number) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(ms)

export function scheduleNow(
  tables: ScheduleTable[] | undefined,
  route: Route | undefined,
  dir: Dir | undefined,
  nowMs: number,
) {
  if (!tables?.length || !route || !dir) return null
  const start = norm(route.dirs?.[dir]?.[0]?.name)
  const table = tables.find((x) => norm(x.from) === start)
  if (!table) return null
  const today = table[dayTypeOf(nowMs)] ?? []
  if (!today.length) return null
  const t = hm(nowMs)
  const next = today.find((x) => x >= t) ?? null
  const tomorrow = next ? null : (table[dayTypeOf(nowMs + 86_400_000)]?.[0] ?? null)
  return { first: today[0], last: today[today.length - 1], next, tomorrow }
}

export function positionAgeSec(at: string, nowMs: number): number | null {
  const m = at.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/)
  if (!m) return null
  const utc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 3, +m[5], +m[6])
  return Math.max(0, Math.round((nowMs - utc) / 1000))
}

export function splitStopName(raw: string) {
  const parts = raw.split(" - ").map((s) => s.trim())
  const title = (s: string) =>
    s
      .toLocaleLowerCase("tr")
      .replace(/(^|[\s.(/-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase("tr"))
  const towards = parts.length > 2 ? parts[parts.length - 1].replace(/\s*Yönü$/i, "") : ""
  return {
    name: title(parts[0] ?? raw),
    district: parts.length > 2 ? parts.slice(1, -1).join(" - ") : (parts[1] ?? ""),
    towards: towards ? title(towards) : "",
  }
}

export const routeTitle = (raw: string) =>
  raw
    .split(" - ")
    .map((x) => splitStopName(x.trim()).name)
    .join(" → ")

export const stopTitle = (stop: { label?: string | null; name: string }) =>
  stop.label || splitStopName(stop.name).name
