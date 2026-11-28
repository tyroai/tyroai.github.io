import { onSessionClear } from "@/lib/sessionCache"
import { iettRequest, IettError, type IettErrorKind, type IettOp } from "./iettApi"
import type { Bus, Route, ScheduleTable } from "./iettLive"

export type Arrival = {
  line: string
  route: string
  time: string | null
  minutes: number | null
  noSignal: boolean
}
export type Notice = { line: string; text: string }
export type SavedStop = {
  code: string
  name: string
  line: string | null
  /** Kısa ad ("Ev", "İş"); yoksa durağın adı. */
  label?: string | null
  /** Yön ("Kadıköy"): aramadaki addan. */
  towards?: string | null
  /** Durağın konumu (eklerken İBB'den; harita hat seçilmemişken de çizilsin). */
  lat?: number
  lon?: number
}
/** Hattın verisi: güzergah (gün), tarife (6 sa) ve son canlı konum (tıklamayla). */
export type LineData = {
  route?: { at: number } & Route
  schedule?: { at: number; tables: ScheduleTable[] }
  live?: { at: number; buses: Bus[] }
  liveError?: IettErrorKind | null
}
export type StopResult = { at: number; arrivals: Arrival[]; notices: Notice[] }

export type IettState = {
  stops: SavedStop[]
  results: Record<string, StopResult>
  pending: Record<string, boolean>
  errors: Record<string, IettErrorKind | null>
  lines: Record<string, LineData>
}

type Fetcher = <T>(op: IettOp, params: Record<string, string>) => Promise<T>

/** Kayıtlı duraklar ve son bakışlar bu tarayıcıda (ev ve iş durağı konum bilgisidir: çıkışta silinir). */
export const IETT_KEY = "tyro-iett-v1"
export const MAX_STOPS = 3
/** Aynı durak bu süre içinde yeniden istenirse ağa gidilmez, eldeki cevap gösterilir. */
export const COOLDOWN_MS = 15_000
/** Canlı konum aynı hat için bu süre içinde yeniden istenmez (İBB'nin saatlik sınırı ortak). */
export const LIVE_COOLDOWN_MS = 60_000
/**
 * Canlı konum kapalı (ürün sahibinin kararı): yalnız İBB'de var ve İBB Azure'dan ulaşılamıyor.
 * İBB erişimi açılırsa `true` yapmak yeter; ara servis işlemi (`positions`) yerinde.
 */
export const LIVE_ENABLED = false
const ROUTE_TTL = 24 * 3600_000
const SCHEDULE_TTL = 6 * 3600_000

const EMPTY: IettState = { stops: [], results: {}, pending: {}, errors: {}, lines: {} }

function read(): IettState {
  try {
    const v = JSON.parse(localStorage.getItem(IETT_KEY) ?? "null")
    if (v?.v !== 1 || !Array.isArray(v.stops)) return EMPTY
    const stops = v.stops
      .filter((s: SavedStop) => /^\d{1,7}$/.test(s?.code) && typeof s.name === "string")
      .slice(0, MAX_STOPS)
      .map((s: SavedStop) => ({
        code: s.code,
        name: s.name,
        line: s.line || null,
        label: typeof s.label === "string" ? s.label.slice(0, 16) : null,
        towards: typeof s.towards === "string" ? s.towards : null,
        ...(Number.isFinite(s.lat) && Number.isFinite(s.lon) ? { lat: s.lat, lon: s.lon } : {}),
      }))
    const obj = (x: unknown) => (x && typeof x === "object" ? (x as Record<string, never>) : {})
    // Canlı konum depoya yazılmaz (anlık); güzergah ve tarife süresi dolana dek kalır.
    const lines: Record<string, LineData> = {}
    // Eski biçimde (İBB) saklanmış tarife atılır: yeni biçim uç tabloları (`tables`).
    for (const [k, d] of Object.entries(obj(v.lines)) as [string, LineData][])
      lines[k] = {
        route: d?.route,
        schedule: Array.isArray(d?.schedule?.tables) ? d.schedule : undefined,
      }
    return { ...EMPTY, stops, results: obj(v.results), lines }
  } catch {
    return EMPTY
  }
}

let state: IettState = typeof localStorage === "undefined" ? EMPTY : read()
const listeners = new Set<() => void>()
const inflight = new Map<string, Promise<boolean>>()
let fetcher: Fetcher = iettRequest
let now = () => Date.now()

function set(next: Partial<IettState>, persist = false) {
  state = { ...state, ...next }
  if (persist) {
    try {
      localStorage.setItem(
        IETT_KEY,
        JSON.stringify({
          v: 1,
          stops: state.stops,
          results: state.results,
          lines: Object.fromEntries(
            Object.entries(state.lines).map(([k, d]) => [
              k,
              { route: d.route, schedule: d.schedule },
            ]),
          ),
        }),
      )
    } catch {
      // Depo kapalı: bu oturumda kalır.
    }
  }
  for (const fn of listeners) fn()
}

export const subscribeIett = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export const getIett = () => state

/**
 * Bir durağın varışlarını yeniler — YALNIZ tıklamadan çağrılır. İstek sürerken ikinci çağrı aynı
 * isteği bekler; son bakış `COOLDOWN_MS`ten yeniyse ağa gidilmez. Hata olursa yeniden denenmez.
 */
export function refreshStop(code: string): Promise<boolean> {
  const running = inflight.get(code)
  if (running) return running
  const last = state.results[code]
  if (last && now() - last.at < COOLDOWN_MS) return Promise.resolve(true)
  set({ pending: { ...state.pending, [code]: true }, errors: { ...state.errors, [code]: null } })
  const job = fetcher<StopResult>("arrivals", { stop: code })
    .then((data) => {
      const result: StopResult = {
        at: typeof data.at === "number" ? data.at : now(),
        arrivals: Array.isArray(data.arrivals) ? data.arrivals : [],
        notices: Array.isArray(data.notices) ? data.notices : [],
      }
      set({ results: { ...state.results, [code]: result } }, true)
      return true
    })
    .catch((err: unknown) => {
      const kind = err instanceof IettError ? err.kind : "network"
      set({ errors: { ...state.errors, [code]: kind } })
      return false
    })
    .finally(() => {
      inflight.delete(code)
      set({ pending: { ...state.pending, [code]: false } })
    })
  inflight.set(code, job)
  const line = state.stops.find((s) => s.code === code)?.line
  if (line) refreshLine(line)
  return job
}

function setLine(line: string, patch: Partial<LineData>, persist = false) {
  set({ lines: { ...state.lines, [line]: { ...state.lines[line], ...patch } } }, persist)
}

/**
 * Hattın canlı konumu (ve gerekiyorsa güzergahı, tarifesi) — yalnız `refreshStop`un içinden, yani
 * tıklamayla. Konum 60 sn içinde yeniden istenmez; hata yeniden denenmez, durağın kendisini bozmaz.
 */
function refreshLine(line: string) {
  const key = `line:${line}`
  if (inflight.has(key)) return
  const d = state.lines[line] ?? {}
  const t = now()
  const jobs: Promise<unknown>[] = []
  if (!d.route || t - d.route.at > ROUTE_TTL)
    jobs.push(
      fetcher<{ at: number } & Route>("route", { line }).then(
        (r) => setLine(line, { route: r }, true),
        () => {},
      ),
    )
  if (!d.schedule || t - d.schedule.at > SCHEDULE_TTL)
    jobs.push(
      fetcher<{ at: number; tables: ScheduleTable[] }>("schedule", { line }).then(
        (r) => setLine(line, { schedule: r }, true),
        () => {},
      ),
    )
  if (LIVE_ENABLED && (!d.live || t - d.live.at > LIVE_COOLDOWN_MS))
    jobs.push(
      fetcher<{ at: number; buses: Bus[] }>("positions", { line }).then(
        (r) =>
          setLine(line, { live: { at: r.at ?? now(), buses: r.buses ?? [] }, liveError: null }),
        (err: unknown) =>
          setLine(line, { liveError: err instanceof IettError ? err.kind : "network" }),
      ),
    )
  if (!jobs.length) return
  const all = Promise.allSettled(jobs).then(() => true)
  inflight.set(key, all)
  all.finally(() => inflight.delete(key))
}

/** Kayıtlı bütün durakları yeniler (tıklama: Yenile, başlık ya da Denetim Merkezi öğesi). */
export const refreshAll = () => Promise.all(state.stops.map((s) => refreshStop(s.code)))

export function addStop(stop: SavedStop) {
  if (state.stops.some((s) => s.code === stop.code) || state.stops.length >= MAX_STOPS) return
  set({ stops: [...state.stops, stop] }, true)
}

export function removeStop(code: string) {
  const results = { ...state.results }
  delete results[code]
  set({ stops: state.stops.filter((s) => s.code !== code), results }, true)
}

export function setStopLine(code: string, line: string | null, label?: string | null) {
  set(
    {
      stops: state.stops.map((s) =>
        s.code === code ? { ...s, line, label: label === undefined ? s.label : label } : s,
      ),
    },
    true,
  )
}

/** Arama ve hat listesi (kayıt değil): yalnız gönderilince ya da durak seçilince. */
export const searchIett = (q: string) =>
  fetcher<{ stops: { code: string; name: string }[] }>("search", { q })
export const linesOf = (stop: string) =>
  fetcher<{ lines: { line: string; route: string }[] }>("lines", { stop })
/** Durağın koordinatı (durak ekleme penceresinin harita önizlemesi; durak seçilince). */
export const stopInfo = (stop: string) =>
  fetcher<{
    stop: { code: string; name: string; towards: string; lat: number; lon: number } | null
  }>("stop", { stop })

function clearIett() {
  inflight.clear()
  set({ ...EMPTY })
}
onSessionClear(clearIett, "iett")

/** Test için: sahte istemci ve saat. */
export function __setIettTesting(deps: { fetcher?: Fetcher; now?: () => number }) {
  if (deps.fetcher) fetcher = deps.fetcher
  if (deps.now) now = deps.now
  clearIett()
}
