// Kurgusal satış geçmişi: 21 ürün × 7 bölge, 209 hafta. Tohumlu; son hafta her zaman dün biten haftadır.
// Hacim ve maliyet tyro Stock ile aynı ölçekte: ayda ağırlık × 650 ton, maliyet dolar × kur.
import { FAMILIES, PRODUCTS, REGIONS, TRY_PER_USD } from "@tyro/world"
import { rng } from "@tyro/ui"
import { ALL, CAL, N, T, WEEKS, calendar, weekIndex } from "./calendar.js"

/** Aile mevsimi: yılın 12 ayı için çarpan */
const SEASON = {
  "İç Cephe": [0.82, 0.86, 0.98, 1.08, 1.06, 1.0, 0.97, 1.04, 1.16, 1.18, 1.0, 0.85], Tavan: [0.86, 0.88, 0.98, 1.06, 1.05, 1.0, 0.98, 1.02, 1.12, 1.14, 1.0, 0.9],
  "Dış Cephe": [0.45, 0.52, 0.85, 1.25, 1.45, 1.4, 1.25, 1.2, 1.3, 1.12, 0.72, 0.49], "Ahşap ve Metal": [0.78, 0.82, 1.0, 1.15, 1.18, 1.12, 1.02, 1.0, 1.05, 1.02, 0.94, 0.86],
  Yapıştırıcı: [0.8, 0.84, 0.98, 1.08, 1.1, 1.08, 1.05, 1.06, 1.1, 1.08, 0.98, 0.86], "Derz Dolgusu": [0.82, 0.85, 0.98, 1.06, 1.1, 1.08, 1.05, 1.05, 1.1, 1.06, 0.97, 0.88],
  "Su Yalıtımı": [0.62, 0.72, 1.05, 1.3, 1.22, 1.02, 0.9, 0.95, 1.2, 1.32, 1.0, 0.7], "Isı Yalıtımı": [0.5, 0.55, 0.8, 1.05, 1.15, 1.12, 1.1, 1.2, 1.45, 1.42, 1.0, 0.66], Zemin: [0.84, 0.88, 1.0, 1.06, 1.05, 1.06, 1.06, 1.05, 1.06, 1.04, 1.0, 0.9],
}
const smooth = (a, w) => { const x = w.getMonth() + (w.getDate() - 12) / 30, i = Math.floor(x), f = x - i, m = (k) => a[(k + 12) % 12], s = (1 - Math.cos(Math.PI * f)) / 2; return m(i) * (1 - s) + m(i + 1) * s }
const SHARE = { Marmara: 0.34, Ege: 0.15, Akdeniz: 0.14, "İç Anadolu": 0.16, Karadeniz: 0.08, "Doğu Anadolu": 0.05, "Güneydoğu Anadolu": 0.08 }
const GROW = { Marmara: 0.05, Ege: 0.08, Akdeniz: 0.11, "İç Anadolu": 0.06, Karadeniz: 0.03, "Doğu Anadolu": 0.09, "Güneydoğu Anadolu": 0.13 }
/** Fiyat esnekliği ön bilgisi: fiyat %1 artınca satış yüzde kaç değişir (aile; tek tek ürünler ezer) */
const ELASTIC = { "İç Cephe": -1.25, Tavan: -1.5, "Dış Cephe": -1.05, "Ahşap ve Metal": -0.8, Yapıştırıcı: -1.6, "Derz Dolgusu": -0.9, "Su Yalıtımı": -0.7, "Isı Yalıtımı": -1.35, Zemin: -0.6, 250210: -0.32, 210210: -0.9 }
/** Maliyetin dolara bağlı payı */
export const IMPORT = { "İç Cephe": 0.48, Tavan: 0.4, "Dış Cephe": 0.52, "Ahşap ve Metal": 0.62, Yapıştırıcı: 0.28, "Derz Dolgusu": 0.35, "Su Yalıtımı": 0.55, "Isı Yalıtımı": 0.3, Zemin: 0.58 }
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
function story(code, region, ago) {
  const ramp = (from, over) => Math.min(1, Math.max(0, (from - ago) / over))
  if (code === "120120" && region === "Ege") return -0.62 * ramp(34, 22) // rakip Ege'ye girdi
  if (code === "210130") return -0.24 * ramp(54, 54) // talep C2TE'ye akıyor
  if (code === "210110") return 0.12 * ramp(54, 54)
  if (code === "110110" && region === "Marmara") return ago === 16 ? -1.0 : ago === 15 ? -0.45 : 0 // stok bitti
  if (code === "210120" && region === "Güneydoğu Anadolu") return 0.34 * ramp(60, 50) // yeni bayiler
  if (code === "230120" && (region === "Akdeniz" || region === "Ege")) return 0.42 * ramp(23, 3) // otel projeleri
  return 0
}
/** Ortak dalgalanma: pazarın, bölgenin ve ailenin kendi havası; toplamda sönmez */
const mood = (key, sd, phi) => { const r = rng(key), out = new Float64Array(N); let e = 0; for (let i = 0; i < N; i++) { e = phi * e + r.gauss(0, sd); out[i] = e } return out }
const market = mood("pazar", 0.018, 0.72), byRegion = REGIONS.map((x) => mood(`bolge:${x}`, 0.02, 0.6)), byFamily = FAMILIES.map((x) => mood(`aile:${x}`, 0.018, 0.6))
const season = Object.fromEntries(FAMILIES.map((f) => [f, Float64Array.from(WEEKS, (w) => Math.log(smooth(SEASON[f], w)))]))

/** Hücre: bir ürünün bir bölgedeki haftalık kg satışı. Bütün rakamların tek kaynağı. */
export const CELLS = ITEMS.flatMap((p) => REGIONS.map((region, ri) => {
  const q = rng(`ufuk:${p.code}:${region}`), wild = p.code === "210210", size = p.weight * 150000 * SHARE[region] * q.between(0.76, 1.26), kg = new Float64Array(N), s = season[p.family]
  let e = 0
  for (let i = 0; i < N; i++) {
    const c = i * Q
    e = 0.4 * e + q.gauss(0, wild ? 0.34 : 0.062)
    kg[i] = Math.round(size * Math.exp((p.g + GROW[region] - 0.05) * ((i - N) / 52) + s[i] - 0.17 * cal[c] + 0.09 * cal[c + 1] - 0.62 * cal[c + 2] - 0.58 * cal[c + 3] - 0.3 * cal[c + 4]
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
