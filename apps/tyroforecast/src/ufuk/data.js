// Kurgusal satış geçmişi: setin ürünleri × 7 bölge, 209 hafta. Tohumlu; son hafta her zaman dün biten haftadır.
// Ana sette hacim ve maliyet tyro Stock ile aynı ölçekte: ayda ağırlık × 650 ton, maliyet dolar × kur.
import { REGIONS, TRY_PER_USD } from "@tyro/world"
import { rng } from "@tyro/ui"
import { FAMILIES, KIN, PRODUCTS, QTY, SET } from "../sets/index.js"
import { ALL, CAL, N, T, WEEKS, calendar, weekIndex } from "./calendar.js"

const FAM = FAMILIES.map((f) => KIN[f]), by = (k) => Object.fromEntries(FAMILIES.map((f, i) => [f, FAM[i][k]]))
/** Aile mevsimi: yılın 12 ayı için çarpan */
const SEASON = by("season")
const smooth = (a, w) => { const x = w.getMonth() + (w.getDate() - 12) / 30, i = Math.floor(x), f = x - i, m = (k) => a[(k + 12) % 12], s = (1 - Math.cos(Math.PI * f)) / 2; return m(i) * (1 - s) + m(i + 1) * s }
const SHARE = { Marmara: 0.34, Ege: 0.15, Akdeniz: 0.14, "İç Anadolu": 0.16, Karadeniz: 0.08, "Doğu Anadolu": 0.05, "Güneydoğu Anadolu": 0.08 }
const GROW = { Marmara: 0.05, Ege: 0.08, Akdeniz: 0.11, "İç Anadolu": 0.06, Karadeniz: 0.03, "Doğu Anadolu": 0.09, "Güneydoğu Anadolu": 0.13 }
/** Fiyat esnekliği ön bilgisi: fiyat %1 artınca satış yüzde kaç değişir (aile; tek tek ürünler ezer) */
const ELASTIC = { ...by("elastic"), ...SET.elastic }
/** Maliyetin dolara bağlı payı */
export const IMPORT = by("usd")
/** Net satış fiyatı / birim maliyet · kampanyanın olağan indirimi · maliyetin yıllık artışı */
export const MARKUP = 1.38, PROMO = 0.08, COST_DRIFT = 0.08

const cal = calendar(), Q = CAL.length
/** Ürün başına ortak sürücüler (geçmiş): lnp ln fiyat (son hafta 0), promo, after (kampanya sonrası çukur), hoard (zam öncesi yığılma) */
export const ITEMS = PRODUCTS.map((p, pi) => {
  const r = rng(`ufuk:${p.code}`), g = r.between(0.09, 0.2), lnp = new Float64Array(N), promo = new Float64Array(N), after = new Float64Array(N), hoard = new Float64Array(N)
  const hikes = []
  for (let y = WEEKS[0].getFullYear(); y <= WEEKS[N - 1].getFullYear(); y++) for (const m of [1, 6]) { const i = weekIndex(new Date(y, m, 1)), q = r.between(0.025, 0.055); if (i > 1 && i < N) hikes.push([i, q]) }
  for (const [i, q] of hikes) { const s = Math.log(1 + q); for (let k = 0; k < i; k++) lnp[k] -= s; for (const [d, z] of [[-2, 1], [-1, 1], [0, -1], [1, -1]]) if (i + d >= 0 && i + d < N) hoard[i + d] += (z * s) / 0.05 }
  for (let i = r.int(4, 16); i < N - 8; i += r.int(36, 54)) { const len = r.int(2, 4); for (let k = 0; k < len; k++) promo[i + k] = 1; for (let k = 0; k < 3; k++) after[i + len + k] = 1 }
  return { ...p, pi, fi: FAMILIES.indexOf(p.family), g, lnp, promo, after, hoard, hikes, elastic: ELASTIC[p.code] ?? ELASTIC[p.family], cost: p.usd * TRY_PER_USD, lira: p.usd * TRY_PER_USD * MARKUP }
})

/** Geçmişe gömülü olaylar: (ürün, bölge, kaç hafta önce) → logaritmik etki. TYRO bunları okumaz, sonucundan bulur. */
const ST = SET.story
function story(code, region, ago) {
  const ramp = (from, over) => Math.min(1, Math.max(0, (from - ago) / over))
  if (code === ST.fall[0] && region === ST.fall[1]) return -0.62 * ramp(34, 22) // rakip bölgeye girdi
  if (code === ST.fade) return -0.24 * ramp(54, 54) // talep bir üst ürüne akıyor
  if (code === ST.rise) return 0.12 * ramp(54, 54)
  if (code === ST.gap[0] && region === ST.gap[1]) return ago === 16 ? -1.0 : ago === 15 ? -0.45 : 0 // stok bitti
  if (code === ST.dealers[0] && region === ST.dealers[1]) return 0.34 * ramp(60, 50) // yeni bayiler
  if (code === ST.boom[0] && ST.boom[1].includes(region)) return 0.42 * ramp(23, 3) // proje dalgası
  return 0
}
/** Ortak dalgalanma: pazarın, bölgenin ve ailenin kendi havası; toplamda sönmez */
const mood = (key, sd, phi) => { const r = rng(key), out = new Float64Array(N); let e = 0; for (let i = 0; i < N; i++) { e = phi * e + r.gauss(0, sd); out[i] = e } return out }
const market = mood("pazar", 0.018, 0.72), byRegion = REGIONS.map((x) => mood(`bolge:${x}`, 0.02, 0.6)), byFamily = FAMILIES.map((x) => mood(`aile:${x}`, 0.018, 0.6))
const season = Object.fromEntries(FAMILIES.map((f) => [f, Float64Array.from(WEEKS, (w) => Math.log(smooth(SEASON[f], w)))]))

/** Takvimin satışa etkisi (ln) setten gelir. Pahalı ürünlerde haftada birkaç adet satılır: orada kesir korunur, yoksa seri basamaklanır */
const W = SET.cal, whole = QTY.k === 1 ? Math.round : (x) => Math.round(x * 1000) / 1000
/** Hücre: bir ürünün bir bölgedeki haftalık kg satışı. Bütün rakamların tek kaynağı. */
export const CELLS = ITEMS.flatMap((p) => REGIONS.map((region, ri) => {
  const q = rng(`ufuk:${p.code}:${region}`), wild = p.code === ST.wild, size = p.weight * 150000 * SHARE[region] * q.between(0.76, 1.26), kg = new Float64Array(N), s = season[p.family]
  let e = 0
  for (let i = 0; i < N; i++) {
    const c = i * Q
    e = 0.4 * e + q.gauss(0, wild ? 0.34 : 0.062)
    kg[i] = whole(size * Math.exp((p.g + GROW[region] - 0.05) * ((i - N) / 52) + s[i] + W[0] * cal[c] + W[1] * cal[c + 1] + W[2] * cal[c + 2] + W[3] * cal[c + 3] + W[4] * cal[c + 4]
      + p.elastic * p.lnp[i] + 0.36 * p.promo[i] - 0.06 * p.after[i] + 0.07 * p.hoard[i] + market[i] + byRegion[ri][i] + byFamily[p.fi][i] + e + story(p.code, region, N - i)))
  }
  return { i: p.pi * REGIONS.length + ri, code: p.code, name: p.name, family: p.family, group: p.group, region, pi: p.pi, fi: p.fi, ri, kg }
}))
/** Geçmiş net birim fiyat (₺/kg): kampanya haftasında indirimli */
export const NET = ITEMS.map((p) => Float64Array.from(p.lnp, (x, i) => p.lira * Math.exp(x) * (1 - PROMO * p.promo[i])))

const picks = new Map()
/** Seçim { code, family, region, group } → hücre sıraları */
export function pick(sel = {}) {
  const key = selKey(sel)
  if (!picks.has(key)) picks.set(key, CELLS.filter((c) => (!sel.code || c.code === sel.code) && (!sel.family || c.family === sel.family) && (!sel.region || c.region === sel.region) && (!sel.group || c.group === sel.group)).map((c) => c.i))
  return picks.get(key)
}
export const selKey = (s = {}) => `${s.code ?? ""}|${s.family ?? ""}|${s.region ?? ""}|${s.group ?? ""}`
const past = new Map()
/** Geçmiş haftalık seri. unit: "lira" | "ton" → { weeks, v, next } */
export function seriesOf(sel = {}, unit = "lira") {
  const key = selKey(sel) + unit
  if (!past.has(key)) {
    const v = new Array(N).fill(0)
    for (const c of pick(sel)) { const x = CELLS[c], net = NET[x.pi]; for (let i = 0; i < N; i++) v[i] += unit === "ton" ? x.kg[i] / 1000 : x.kg[i] * net[i] }
    past.set(key, { weeks: WEEKS, v, next: ALL.slice(N, T) })
  }
  return past.get(key)
}
export { FAMILIES, PRODUCTS, REGIONS }
