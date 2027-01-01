// Sayı, para, tarih biçimi. Türkçe: %12,4 · ₺48,6 Mn · 14,8 bin ton · 12 Oca. İngilizce uygulamalar `setLocale("en")`.
let L = "tr"
export const setLocale = (l) => { L = l === "en" ? "en" : "tr" }
/** Kitin kendi metinleri: tx("Kapat", "Close") */
export const tx = (tr, en) => (L === "en" ? en : tr)
export const locale = () => (L === "en" ? "en-US" : "tr-TR")

const cache = new Map()
function nf(o) {
  const k = L + JSON.stringify(o)
  if (!cache.has(k)) cache.set(k, new Intl.NumberFormat(locale(), o))
  return cache.get(k)
}
/** 1204560 → "1.204.560" · digits: ondalık */
export const num = (v, digits = 0) => (v == null || Number.isNaN(v) ? "–" : nf({ minimumFractionDigits: 0, maximumFractionDigits: digits }).format(v))
/** Sıfıra yuvarlanan değer işaret taşımaz: "−%0" yazılmaz */
export const isZero = (v, digits = 0) => Number(Math.abs(v).toFixed(digits)) === 0
const minus = (v, digits) => (v < 0 && !isZero(v, digits) ? "−" : "")
const plus = (v, digits) => (v > 0 && !isZero(v, digits) ? "+" : "")
/** 0.124 → "%12,4" */
export const pct = (v, digits = 0) => {
  if (v == null || Number.isNaN(v)) return "–"
  const n = nf({ minimumFractionDigits: 0, maximumFractionDigits: digits }).format(Math.abs(v) * 100), s = minus(v * 100, digits)
  return L === "en" ? `${s}${n}%` : `${s}%${n}`
}
/** İşaretli fark: +%4,2 / −%1,8 */
export const signedPct = (v, digits = 1) => (v == null ? "–" : `${plus(v * 100, digits)}${pct(v, digits)}`)
export const signed = (v, digits = 0) => (v == null ? "–" : `${plus(v, digits)}${minus(v, digits)}${num(Math.abs(v), digits)}`)

const STEPS = { tr: [[1e12, "Tn"], [1e9, "Mr"], [1e6, "Mn"], [1e4, "bin", 1e3]], en: [[1e12, "T"], [1e9, "B"], [1e6, "M"], [1e4, "K", 1e3]] }
/** Büyük sayıyı parçala: 48600000 → { n: 48.6, unit: "Mn", digits: 1 } */
export function parts(v, digits) {
  const a = Math.abs(v ?? 0)
  for (const [min, unit, div] of STEPS[L]) {
    if (a >= min) {
      const n = v / (div ?? min)
      return { n, unit, digits: digits ?? (Math.abs(n) >= 100 ? 0 : 1) }
    }
  }
  return { n: v ?? 0, unit: "", digits: digits ?? (a < 10 && !Number.isInteger(a) ? 1 : 0) }
}
/** 14820 → "14,8 bin" */
export const compact = (v, digits) => {
  if (v == null || Number.isNaN(v)) return "–"
  const p = parts(v, digits)
  return num(p.n, p.digits) + (p.unit ? (L === "en" ? "" : " ") + p.unit : "")
}
const SYMBOL = { TRY: "₺", USD: "$", EUR: "€", GBP: "£" }
export const symbol = (c) => SYMBOL[c] ?? c
/** ₺48,6 Mn */
export const money = (v, cur = "TRY", digits) => (v == null ? "–" : `${v < 0 ? "−" : ""}${symbol(cur)}${compact(Math.abs(v), digits)}`)
/** ₺48.612.300 */
export const moneyFull = (v, cur = "TRY", digits = 0) => (v == null ? "–" : `${v < 0 ? "−" : ""}${symbol(cur)}${num(Math.abs(v), digits)}`)

// ── Tarih (yerel gün) ──
export const DAY = 86400000
export const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) }
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1)
export const daysBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY)
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
export const parseIso = (s) => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d || 1) }
/** Haftanın pazartesisi */
export const weekStart = (d) => addDays(d, -((d.getDay() + 6) % 7))
const dcache = new Map()
const df = (o) => { const k = L + JSON.stringify(o); if (!dcache.has(k)) dcache.set(k, new Intl.DateTimeFormat(locale(), o)); return dcache.get(k) }
const asDate = (d) => (d instanceof Date ? d : parseIso(d))
/** 12 Oca */
export const day = (d) => df({ day: "numeric", month: "short" }).format(asDate(d))
/** 12 Ocak 2027 */
export const dayLong = (d) => df({ day: "numeric", month: "long", year: "numeric" }).format(asDate(d))
/** Oca · long: Ocak */
export const month = (d, long) => df({ month: long ? "long" : "short" }).format(asDate(d))
/** Mar 2026: iki haneli yıl gün sanılıyordu. Dar eksende `month`, yılı yalnız ilk aya yaz. */
export const monthYear = (d) => df({ month: "short", year: "numeric" }).format(asDate(d))
export const weekday = (d, long) => df({ weekday: long ? "long" : "short" }).format(asDate(d))
export const clock = (d) => df({ hour: "2-digit", minute: "2-digit" }).format(d)
/** bugün · yarın · 5 gün sonra · 3 gün önce */
export function rel(d) {
  const n = daysBetween(today(), asDate(d))
  if (L === "en") return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? `in ${n} days` : `${-n} days ago`
  return n === 0 ? "bugün" : n === 1 ? "yarın" : n === -1 ? "dün" : n > 0 ? `${n} gün sonra` : `${-n} gün önce`
}

// ── Metin ──
export const lower = (s) => String(s ?? "").toLocaleLowerCase("tr")
/** Aramada büyük/küçük ve Türkçe harf farkı olmasın */
export const fold = (s) => lower(s).replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u").replace(/â/g, "a").normalize("NFKD").replace(/[̀-ͯ]/g, "")
export const slug = (s) => fold(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
export const initials = (s) => String(s ?? "").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toLocaleUpperCase("tr")
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const sum = (a, f = (x) => x) => a.reduce((s, x, i) => s + (f(x, i) || 0), 0)
export const groupBy = (a, f) => a.reduce((m, x) => { const k = f(x); (m[k] ??= []).push(x); return m }, {})
