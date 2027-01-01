// Tahmin motoru: tarayıcıda çalışan gerçek model. Her ürün × bölge hücresinde haftalık satışın logaritması ağırlıklı en küçük
// karelerle açıklanır: düzey + sönümlü eğilim + mevsim (4 harmonik) + takvim + fiyat + kampanya; kalan hata AR(1).
// Toplamlar hücrelerin toplamıdır (aile, bölge ve ürün her zaman birbirini tutar). Belirsizlik: seçimin kendi hatasından 160 olası yol.
import { DAY, rng } from "@tyro/ui"
import { ALL, CAL, H, N, T, calendar, weekIndex } from "./calendar.js"
import { CELLS, IMPORT, COST_DRIFT, ITEMS, NET, PROMO, pick, selKey } from "./data.js"

const K = 4, C0 = 2 + 2 * K, P0 = C0 + CAL.length, P = P0 + 4, C = CELLS.length, DAMP = 0.965, SEEN = 104
/** Katmanlar: hücre başına logaritmik katkı bu sırayla saklanır */
export const PARTS = [["duzey", "Düzey"], ["egilim", "Eğilim"], ["mevsim", "Mevsim"], ["takvim", "Takvim"], ["fiyat", "Fiyat"], ["kampanya", "Kampanya"], ["duzeltme", "Düzeltme"]]
export const L = PARTS.length
/** Az kullanılanı atan küçük önbellek */
export function memo(size) { const m = new Map(); return (key, make) => { if (m.has(key)) { const v = m.get(key); m.delete(key); m.set(key, v); return v } const v = make(); m.set(key, v); if (m.size > size) m.delete(m.keys().next().value); return v } }

const WAVE = new Float64Array(T * 2 * K)
ALL.forEach((w, i) => { const p = (2 * Math.PI * (w - new Date(w.getFullYear(), 0, 1))) / (365.25 * DAY); for (let k = 0; k < K; k++) { WAVE[i * 2 * K + 2 * k] = Math.sin((k + 1) * p); WAVE[i * 2 * K + 2 * k + 1] = Math.cos((k + 1) * p) } })
const CAL0 = calendar()
/** Ürünün açıklayıcı satırları: [1, t, dalgalar, takvim, ln fiyat, kampanya, kampanya sonrası, zam yığılması] */
const X = ITEMS.map((p) => { const x = new Float64Array(N * P); for (let i = 0; i < N; i++) { const o = i * P; x[o] = 1; x[o + 1] = (i - N) / 52; x.set(WAVE.subarray(i * 2 * K, (i + 1) * 2 * K), o + 2); x.set(CAL0.subarray(i * CAL.length, (i + 1) * CAL.length), o + C0); x[o + P0] = p.lnp[i]; x[o + P0 + 1] = p.promo[i]; x[o + P0 + 2] = p.after[i]; x[o + P0 + 3] = p.hoard[i] } return x })
const LOG = CELLS.map((c) => Float64Array.from(c.kg, (v) => Math.log(Math.max(1, v))))
const RIDGE = Array.from({ length: P }, (_, a) => (a === 0 ? 1e-6 : a === 1 ? 0.5 : a < C0 ? 0.05 : a < P0 ? 0.12 : a === P0 ? 0.72 : 0.15))

const fits = memo(16)
/** Bütün hücreleri `at` haftasına kadar (hariç) öğren → { beta[C × P], phi[C], last[C] } */
export const fitAll = (at = N) => fits(at, () => {
  const beta = new Float64Array(C * P), phi = new Float64Array(C), last = new Float64Array(C), from = Math.max(0, at - 182), n = at - from
  const w = Float64Array.from({ length: n }, (_, i) => 0.5 ** ((n - i) / 78)), wx = new Float64Array(n * P), e = new Float64Array(n)
  for (const p of ITEMS) {
    const x = X[p.pi], A = new Float64Array(P * P)
    for (let i = 0; i < n; i++) { const o = (from + i) * P; for (let a = 0; a < P; a++) { const q = (wx[i * P + a] = w[i] * x[o + a]); if (q) for (let c = 0; c <= a; c++) A[a * P + c] += q * x[o + c] } }
    for (let a = 0; a < P; a++) A[a * P + a] += RIDGE[a] // az veriden öğrenilen etkiler sıfıra çekilir
    for (let j = 0; j < P; j++) for (let i = j; i < P; i++) { let s = A[i * P + j]; for (let k = 0; k < j; k++) s -= A[i * P + k] * A[j * P + k]; A[i * P + j] = i === j ? Math.sqrt(s) : s / A[j * P + j] } // Cholesky: ürünün 7 bölgesi aynı matrisi paylaşır
    for (let c = p.pi * 7; c < p.pi * 7 + 7; c++) {
      const y = LOG[c], b = beta.subarray(c * P, c * P + P)
      for (let i = 0; i < n; i++) for (let a = 0; a < P; a++) b[a] += wx[i * P + a] * y[from + i]
      b[P0] += 0.6 * p.elastic // fiyat zamanla birlikte değişir: bilinen esnekliğe yaslanır
      for (let i = 0; i < P; i++) { for (let k = 0; k < i; k++) b[i] -= A[i * P + k] * b[k]; b[i] /= A[i * P + i] }
      for (let i = P - 1; i >= 0; i--) { for (let k = i + 1; k < P; k++) b[i] -= A[k * P + i] * b[k]; b[i] /= A[i * P + i] }
      let s0 = 0, s1 = 0
      for (let i = 0; i < n; i++) { let f = 0; const o = (from + i) * P; for (let a = 0; a < P; a++) f += x[o + a] * b[a]; e[i] = y[from + i] - f; if (i > n - 90) { s1 += e[i] * e[i - 1]; s0 += e[i - 1] ** 2 } }
      phi[c] = Math.min(0.9, Math.max(0, s1 / (s0 || 1))); last[c] = e[n - 1]
    }
  }
  return { at, beta, phi, last }
})
const matches = (ev, c) => (!ev.code || ev.code === c.code) && (!ev.family || ev.family === c.family) && (!ev.region || ev.region === c.region)
export const ZERO = { fiyat: 0, kur: 0, buyume: 0, kampanya: 0 }
/** Geleceğin sürücüleri: her hücre ve ileri hafta için ln fiyat, kampanya, çukur, yığılma, büyüme, indirim, maliyet çarpanı */
function drive({ levers = ZERO, events = [], guards = {} }) {
  const size = C * H, d = { lnp: new Float64Array(size), promo: new Float64Array(size), after: new Float64Array(size), hoard: new Float64Array(size), grow: new Float64Array(size), fx: new Float64Array(size), disc: new Float64Array(size), jump: new Float64Array(size), cost: new Float64Array(C), guard: new Float64Array(C) }
  const { fiyat = 0, kur = 0, buyume = 0, kampanya = 0 } = levers, evs = events.map((e) => ({ ...e, z: weekIndex(e.date) - N })).filter((e) => e.z >= 0)
  for (const c of CELLS) {
    const o = c.i * H, imp = IMPORT[c.family], p0 = Math.log(1 + fiyat) + Math.log(1 + kur * imp * 0.7), g = Math.log(1 + buyume), share = kampanya / 52
    d.cost[c.i] = 1 + kur * imp; d.guard[c.i] = guards[c.code] ?? 0
    for (let i = 0; i < H; i++) { d.lnp[o + i] = p0; d.jump[o + i] = fiyat * fiyat; d.grow[o + i] = (g * (i + 0.5)) / 52; d.fx[o + i] = -0.12 * Math.log(1 + kur); d.promo[o + i] = d.after[o + i] = share; d.disc[o + i] = PROMO * share }
    for (const e of evs) {
      if (!matches(e, c)) continue
      if (e.kind === "zam") { const s = Math.log(1 + e.pct); for (let i = e.z; i < H; i++) { d.lnp[o + i] += s; d.jump[o + i] += e.pct ** 2 } for (const [k, z] of [[-2, 1], [-1, 1], [0, -1], [1, -1]]) if (e.z + k >= 0 && e.z + k < H) d.hoard[o + e.z + k] += (z * s) / 0.05 }
      else { const q = e.pct / PROMO; for (let i = e.z; i < Math.min(H, e.z + e.len); i++) { d.promo[o + i] += q; d.disc[o + i] += e.pct } for (let i = e.z + e.len; i < Math.min(H, e.z + e.len + 3); i++) d.after[o + i] += q }
    }
  }
  return d
}
/**
 * Hücre hücre tahmin. what: { levers, events, guards, fixes: { kod: ln düzeltme }, shift: { kurban: gün } }; at: tahminin çıktığı hafta.
 * Geçmişten çıkan tahmin o günkü fiyat ve kampanya takvimini bilir, satışı bilmez.
 * → { at, kg, net (₺/kg), cost (₺/kg), off (indirim), parts (ln katkı) } hepsi [hücre × H]
 */
export function project(what = {}, at = N) {
  const m = fitAll(at), d = drive(what), cal = calendar(what.shift), kg = new Float64Array(C * H), net = new Float64Array(C * H), cost = new Float64Array(C * H), off = new Float64Array(C * H), parts = new Float64Array(C * H * L), Q = CAL.length
  const ramp = new Float64Array(H); let t = 0
  for (let i = 0; i < H; i++) { t += DAMP ** i / 52; ramp[i] = t }
  for (const c of CELLS) {
    const p = ITEMS[c.pi], b = m.beta.subarray(c.i * P, c.i * P + P), o = c.i * H, ref = p.lnp[at - 1], level = b[0] + b[1] * ((at - N) / 52) + b[P0] * ref, push = what.fixes?.[c.code] ?? 0
    let ar = m.last[c.i]
    for (let i = 0; i < H; i++) {
      const abs = at + i, f = abs - N, q = (o + i) * L, j = o + f, ahead = f >= 0
      const lnp = ahead ? d.lnp[j] : p.lnp[abs], promo = ahead ? d.promo[j] : p.promo[abs], after = ahead ? d.after[j] : p.after[abs], hoard = ahead ? d.hoard[j] : p.hoard[abs], disc = ahead ? d.disc[j] : PROMO * p.promo[abs]
      ar *= m.phi[c.i]
      let wave = 0, days = 0
      for (let k = 0; k < 2 * K; k++) wave += WAVE[abs * 2 * K + k] * b[2 + k]
      for (let k = 0; k < Q; k++) days += cal[abs * Q + k] * b[C0 + k]
      parts[q] = level + ar; parts[q + 1] = b[1] * ramp[i] + (ahead ? d.grow[j] : 0); parts[q + 2] = wave; parts[q + 3] = days
      parts[q + 4] = b[P0] * (lnp - ref) + b[P0 + 3] * hoard + (ahead ? d.fx[j] - bend(b[P0]) * d.jump[j] : 0); parts[q + 5] = b[P0 + 1] * promo + b[P0 + 2] * after; parts[q + 6] = push + (ahead ? d.guard[c.i] : 0)
      kg[o + i] = Math.exp(parts[q] + parts[q + 1] + parts[q + 2] + parts[q + 3] + parts[q + 4] + parts[q + 5] + parts[q + 6])
      net[o + i] = p.lira * Math.exp(lnp) * (1 - disc); off[o + i] = disc; cost[o + i] = p.cost * (ahead ? d.cost[c.i] * (1 + COST_DRIFT) ** (f / 52) : 1)
    }
  }
  return { at, kg, net, cost, off, parts }
}
/** Geçmiş bir haftanın aynı katmanlara ayrılmış ln değeri (köprü için) */
export function pastParts(c, abs) {
  const b = fitAll(N).beta.subarray(c * P, c * P + P), p = ITEMS[CELLS[c].pi], out = new Float64Array(L)
  out[0] = b[0]; out[1] = b[1] * ((abs - N) / 52)
  for (let k = 0; k < 2 * K; k++) out[2] += WAVE[abs * 2 * K + k] * b[2 + k]
  for (let k = 0; k < CAL.length; k++) out[3] += CAL0[abs * CAL.length + k] * b[C0 + k]
  out[4] = b[P0] * p.lnp[abs] + b[P0 + 3] * p.hoard[abs]; out[5] = b[P0 + 1] * p.promo[abs] + b[P0 + 2] * p.after[abs]
  return out
}
/** Büyük fiyat hareketi esneklikten fazlasını götürür (müşteri rakibe döner): ln satış −= bend × fark² */
export const bend = (elastic) => 2 + 2 * Math.abs(elastic)
/** Hücrenin öğrendiği katsayılar: { esneklik, kampanya (olağan indirimde artış), cukur, ramazan… } */
export function learned(c, at = N) { const b = fitAll(at).beta.subarray(c * P, c * P + P); return { esneklik: b[P0], kampanya: b[P0 + 1], cukur: b[P0 + 2], yigilma: b[P0 + 3], egilim: b[1], ...Object.fromEntries(CAL.map((k, i) => [k, b[C0 + i]])) } }

// ── Belirsizlik ──
const seen = memo(16)
const fitted = (at) => seen(at, () => { const m = fitAll(at), out = new Float64Array(C * SEEN); for (const c of CELLS) { const b = c.i * P, x = X[c.pi]; for (let i = Math.max(0, SEEN - at); i < SEEN; i++) { let f = 0; const o = (at - SEEN + i) * P; for (let a = 0; a < P; a++) f += x[o + a] * m.beta[b + a]; out[c.i * SEEN + i] = Math.exp(f) } } return out })
const noises = memo(260)
/** Seçimin kendi hatası: { phi, sigma }; toplam küçük hücrelerden daha az oynar */
export const noiseOf = (sel, unit, at) => noises(`${selKey(sel)}${unit}${at}`, () => {
  const f = fitted(at), e = []
  for (let i = Math.max(0, SEEN - at); i < SEEN; i++) { let a = 0, b = 0; for (const c of pick(sel)) { const k = at - SEEN + i, u = unit === "ton" ? 1 : NET[CELLS[c].pi][k]; a += CELLS[c].kg[k] * u; b += f[c * SEEN + i] * u } e.push(Math.log(a / b)) }
  let s0 = 0, s1 = 0, q = 0
  for (let i = 1; i < e.length; i++) { s1 += e[i] * e[i - 1]; s0 += e[i - 1] ** 2 }
  const phi = Math.min(0.88, Math.max(0, s1 / (s0 || 1)))
  for (let i = 1; i < e.length; i++) q += (e[i] - phi * e[i - 1]) ** 2
  return { phi, sigma: 1.15 * Math.sqrt(q / Math.max(1, e.length - 1)) }
})
export const PATHS = 160
let draws
/** Aynı zarlar her hesapta: kol oynayınca ışık titremez, yalnız kayar. Yolların yarısı diğer yarının aynası. */
function dice() { if (!draws) { const r = rng("ufuk"), h = PATHS / 2; draws = { a: Float64Array.from({ length: h * H }, () => r.gauss()), b: Float64Array.from({ length: h * H }, () => r.gauss()), c: Float64Array.from({ length: h }, () => r.gauss()) } } return draws }
/** Orta yol + hata → { paths, mid, lo, hi } (lo-hi: yolların %80'i) */
export function spread(mid, { phi, sigma }, h = H) {
  const { a, b, c } = dice(), half = PATHS / 2, paths = Array.from({ length: PATHS }, () => new Float64Array(h)), lo = [], hi = [], col = new Float64Array(PATHS)
  for (let j = 0; j < half; j++) { let e = 0, drift = 0; for (let i = 0; i < h; i++) { e = phi * e + sigma * a[j * H + i]; drift += sigma * 0.22 * b[j * H + i]; const d = Math.exp(e + drift + (0.035 * c[j] * i) / 52); paths[j][i] = mid[i] * d; paths[half + j][i] = mid[i] / d } }
  for (let i = 0; i < h; i++) { for (let j = 0; j < PATHS; j++) col[j] = paths[j][i]; col.sort(); lo.push(col[PATHS * 0.1]); hi.push(col[PATHS * 0.9 - 1]) }
  return { paths, mid, lo, hi }
}
