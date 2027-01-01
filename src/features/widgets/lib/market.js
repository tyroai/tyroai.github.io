
import { MARKET_CATALOG } from "@/lib/marketCatalog"

const TRUNCGIL = "https://finans.truncgil.com/v4/today.json"
const ECB = "https://api.frankfurter.dev/v1/latest?base=TRY&symbols=USD,EUR"
const TTL = 5 * 60_000
const RETRY_TTL = 60_000
const TIMEOUT_MS = 5000
const KEEP_PRIMARY = 3 * 24 * 60 * 60_000
const KEY = "tyro-market-v1"

const TRUNCGIL_ROWS = MARKET_CATALOG.filter((r) => r.key)

export const CBOT_LINKS = [
  { id: "wheat", href: "https://www.tradingview.com/symbols/CBOT-ZW1!/" },
  { id: "corn", href: "https://www.tradingview.com/symbols/CBOT-ZC1!/" },
  { id: "soy", href: "https://www.tradingview.com/symbols/CBOT-ZS1!/" },
]

const num = (v) => {
  const n = typeof v === "string" ? Number(v.replace(/\./g, "").replace(",", ".")) : Number(v)
  return Number.isFinite(n) ? n : null
}

export function parseTruncgil(data) {
  const rows = TRUNCGIL_ROWS.map((r) => {
    const raw = data?.[r.key]
    const value = num(raw?.Selling) || num(raw?.Buying)
    return value ? { ...r, value: value * (r.unit ?? 1), change: num(raw?.Change) } : null
  }).filter(Boolean)
  const at =
    typeof data?.Update_Date === "string"
      ? new Date(`${data.Update_Date.trim().replace(" ", "T")}+03:00`)
      : null
  return { rows, at: at && !Number.isNaN(at.getTime()) ? at : null, source: "truncgil" }
}

export function parseEcb(data) {
  const rates = data?.rates ?? {}
  const rows = TRUNCGIL_ROWS.filter((r) => r.kind === "fx")
    .map((r) => (rates[r.key] ? { ...r, value: (r.unit ?? 1) / rates[r.key], change: null } : null))
    .filter(Boolean)
  const at = data?.date ? new Date(`${data.date}T16:00:00Z`) : null
  return { rows, at, source: "ecb" }
}

let cache = null
let inflight = null

async function getJson(url) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { cache: "no-store", signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

const fresh = () => `${TRUNCGIL}?t=${Math.floor(Date.now() / 60_000)}`

const RETRY_MS = [600, 2000]
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function readPrimary() {
  for (let i = 0; ; i++) {
    let got = null
    let timedOut = false
    try {
      got = parseTruncgil(await getJson(fresh()))
    } catch (e) {
      timedOut = e?.name === "AbortError"
    }
    if (got?.rows.length) return { ...got, okAt: Date.now() }
    if (timedOut || i === RETRY_MS.length) return null
    await wait(RETRY_MS[i])
  }
}

const readBackup = () =>
  getJson(ECB).then(
    (data) => {
      const out = parseEcb(data)
      return out.rows.length ? out : null
    },
    () => null,
  )

function loadLast() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    if (v?.source !== "truncgil" || !v.rows?.length || !Number.isFinite(v.okAt)) return null
    return { ...v, at: v.at ? new Date(v.at) : null }
  } catch {
    return null
  }
}

function saveLast(value) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
  }
}

export function peekMarket() {
  return cache?.value ?? loadLast()
}

let misses = 0
const retryTtl = () => Math.min(RETRY_TTL * 2 ** Math.max(0, misses - 1), 15 * 60_000)

export function fetchMarket({ force = false } = {}) {
  const ttl = cache && (cache.value.stale || cache.value.source === "ecb") ? retryTtl() : TTL
  if (!force && cache && Date.now() - cache.fetchedAt < ttl) return Promise.resolve(cache.value)
  if (inflight) return inflight
  inflight = (async () => {
    try {
      const primary = await readPrimary()
      if (primary) {
        misses = 0
        saveLast(primary)
        cache = { value: primary, fetchedAt: Date.now() }
        return primary
      }
      const last = cache?.value.source === "truncgil" ? cache.value : loadLast()
      const keep = last && Date.now() - last.okAt < KEEP_PRIMARY
      const backup = keep ? null : await readBackup()
      misses += 1
      const value = backup ?? (last ? { ...last, stale: true } : null)
      if (value) cache = { value, fetchedAt: Date.now() }
      return value
    } finally {
      inflight = null
    }
  })()
  return inflight
}

export function resetMarketCache() {
  misses = 0
  cache = null
  inflight = null
}
