// Dünya: bir varsayım kümesinin (kollar, olaylar, düzeltmeler, hücreler) bütün rakamları. Ekranlar rakamı yalnız buradan alır.
// Aynı varsayım aynı nesneyi döndürür; içindeki her hesap ilk sorulduğunda yapılır ve saklanır.
import { sum } from "@tyro/ui"
import { ALL, CAL, CAL_NAME, H, KURBAN, MONTHS, MONTH_AT, N, SPLIT, STONES, calendar, aheadOf, weekIndex, weeksOfMonth, yearBefore } from "../ufuk/calendar.js"
import { CELLS, FAMILIES, ITEMS, NET, PRODUCTS, REGIONS, pick, selKey, seriesOf } from "../ufuk/data.js"
import { L, PARTS, PATHS, ZERO, bend, learned, memo, noiseOf, pastParts, project, spread } from "../ufuk/model.js"
import { basisOf, defaultEvents } from "./store.js"

const F = FAMILIES.length, worlds = memo(18)
/** Hedefin yıllık tahmine göre yüksekliği (aile) */
const STRETCH = { "İç Cephe": 0.012, Tavan: -0.008, "Dış Cephe": 0.046, "Ahşap ve Metal": 0.018, Yapıştırıcı: 0.024, "Derz Dolgusu": 0.006, "Su Yalıtımı": -0.015, "Isı Yalıtımı": 0.031, Zemin: 0.009 }
const sign = (b) => JSON.stringify(basisOf(b.levers, b.events, b.fixes, b.guards))
const inFamily = (sel, family) => (!sel.family || sel.family === family) && (!sel.code || PRODUCTS.find((p) => p.code === sel.code).family === family)
const logMean = (a, b) => (a <= 0 || b <= 0 ? 0 : Math.abs(a / b - 1) < 1e-9 ? a : (a - b) / Math.log(a / b))
/** Varsayım yokken sistemin tahmini (hedef bunun üstüne kurulur) */
export const BASELINE = { levers: ZERO, events: defaultEvents() }

/**
 * what: { levers, events, fixes, guards, cells, held, byCalendar, shift }. held: kilitli ay ve elle yazılan hücre → konduğu andaki varsayım;
 * kollar, olaylar ve düzeltmeler sonradan değişse de o yerler kendi varsayımının haftalarında durur.
 */
export const worldOf = (what = BASELINE) => worlds(JSON.stringify(what), () => build(what))
/** Deneme (kaydetmez): ayın hücrelerine yazılsaydı. ks: { aile: k } */
export function tryCells(w, month, ks) { const cells = { ...w.what.cells }, held = { ...w.what.held }; for (const [f, k] of Object.entries(ks)) { const key = `${month}|${f}`; cells[key] = { why: "", ...cells[key], k: Math.max(0, k) }; delete held[key] } return worldOf({ ...w.what, cells, held }) }
/**
 * Ayın hedef açığını kapatan hücreler: { aile: k } ya da null (açık yok). Elle yazılmış hücreye dokunmaz; hedefin altında kalanlara
 * açıkları oranında, yetmezse kalanı hepsine payınca dağıtır. Önizleme tryCells, kayıt editCells ile aynı değeri alır
 */
export function fillMonth(w, month, unit = "lira") {
  const m = w.ledger(unit)[MONTH_AT.get(month)], open = m.cells.filter((c) => !c.edit), free = open.length ? open : m.cells, need = m.target - m.value; if (!(need > 0)) return null
  const low = free.map((c) => Math.max(0, c.target - c.value)), all = sum(low), part = all ? Math.min(need, all) / all : 0, rest = need - part * all, mass = sum(free, (c) => c.value - c.done) || 1
  return Object.fromEntries(free.map((c, i) => [c, low[i] * part + (rest * (c.value - c.done)) / mass]).filter(([, v]) => v > m.target * 1e-7).map(([c, v]) => [c.family, w.factorFor(month, c.family, c.value + v, unit)]))
}
function build(what) {
  const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }
  const at = (n) => once(`p${n}`, () => project(what, n))
  // Elle düzeltilen hücreler: ay × aile çarpanı
  const K = new Float64Array(F * 12).fill(1)
  for (const [key, c] of Object.entries(what.cells ?? {})) { const [m, f] = key.split("|"), i = MONTH_AT.get(m), q = FAMILIES.indexOf(f); if (i !== undefined && q >= 0) K[q * 12 + i] = c.k }
  // Tutulan yerler: ay × aile → konduğu andaki varsayım (bugünküyle aynıysa yazılmaz). Hücrenin kendi varsayımı ayınkinden önce gelir
  const pins = new Map(), today = sign(what), held = what.held ?? {}
  for (const [key, b] of Object.entries(held)) { const [m, f] = key.split("|"), i = MONTH_AT.get(m); if (i === undefined || sign(b) === today) continue; if (f) pins.set(FAMILIES.indexOf(f) * 12 + i, b); else FAMILIES.forEach((q, n) => { if (!held[`${m}|${q}`]) pins.set(n * 12 + i, b) }) }
  /** Tutulan yerde haftanın o günkü hâli / bugünkü hâli, birim birim */
  const stay = (unit) => once(`K${unit}`, () => { const out = new Map(); for (const [at, b] of pins) { const f = Math.floor(at / 12), now = raw({}, unit).get(f), was = worldOf(b).raw({}, unit).get(f); out.set(at, Float64Array.from(now, (v, i) => (v > 0 && was[i] > 0 ? was[i] / v : 1))) } return out })
  /** Haftanın aydaki çarpanı: düzeltme × tutulan */
  const factor = (f, m, i, kept) => K[f * 12 + m] * (kept.get(f * 12 + m)?.[i] ?? 1)
  /** Aile × hafta çarpanları (iki aya düşen hafta payınca) */
  const byWeek = (unit) => once(`KW${unit}`, () => { const out = new Float64Array(F * H), kept = stay(unit); for (let f = 0; f < F; f++) for (let i = 0; i < H; i++) out[f * H + i] = sum(SPLIT[N + i], ([k, s]) => s * (MONTH_AT.has(k) ? factor(f, MONTH_AT.get(k), i, kept) : 1)); return out })
  const unitOf = (p, c, j, unit) => (unit === "ton" ? 0.001 : unit === "kar" ? p.net[j] - p.cost[j] : p.net[j])
  /** Aile başına düzeltmesiz haftalık seri */
  const raw = (sel, unit, n = N) => once(`r${n}${unit}${selKey(sel)}`, () => { const p = at(n), out = new Map(); for (const c of pick(sel)) { const f = CELLS[c].fi; if (!out.has(f)) out.set(f, new Float64Array(H)); const v = out.get(f); for (let i = 0; i < H; i++) v[i] += p.kg[c * H + i] * unitOf(p, c, c * H + i, unit) } return out })
  /** Haftalık beklenen seri (düzeltmeler içinde) */
  const weekly = (sel = {}, unit = "lira", n = N) => once(`w${n}${unit}${selKey(sel)}`, () => { const out = new Array(H).fill(0), KW = byWeek(unit), back = N - n; for (const [f, v] of raw(sel, unit, n)) for (let i = 0; i < H; i++) out[i] += v[i] * (i < back ? 1 : KW[f * H + i - back]); return out })
  /** Işık: { at, weeks, mid, lo, hi, paths }; n: tahminin çıktığı hafta (N: bugün), h: hafta sayısı */
  const run = (sel = {}, unit = "lira", n = N, h = H) => once(`u${n}${h}${unit}${selKey(sel)}`, () => ({ at: n, weeks: ALL.slice(n, n + h), ...spread(weekly(sel, unit, n).slice(0, h), noiseOf(sel, unit === "kar" ? "lira" : unit, n), h) }))
  /** Ayın gerçekleşen kârı: satış × (o günkü net fiyat − maliyet) */
  const earned = (sel, key) => sum(weeksOfMonth(key), ([i, f]) => (i < N ? f * sum(pick(sel), (c) => CELLS[c].kg[i] * (NET[CELLS[c].pi][i] - ITEMS[CELLS[c].pi].cost)) : 0))
  const actual = (sel, unit, key) => { if (unit === "kar") return earned(sel, key); const { v } = seriesOf(sel, unit); return sum(weeksOfMonth(key), ([i, f]) => (i < N ? v[i] * f : 0)) }

  /** 12 ay: { key, date, value (gerçekleşen + tahmin), sistem (düzeltmesiz), done (gerçekleşen kısım), last (geçen yıl), target, k } */
  const months = (sel = {}, unit = "lira") => once(`m${unit}${selKey(sel)}`, () => MONTHS.map((m) => {
    const done = actual(sel, unit, m.key), ws = weeksOfMonth(m.key).filter(([i]) => i >= N)
    let value = done, sistem = done; const kept = stay(unit)
    for (const [f, v] of raw(sel, unit)) for (const [i, q] of ws) { const s = v[i - N] * q; sistem += s; value += s * factor(f, m.i, i - N, kept) }
    return { ...m, value, sistem, done, k: sistem > done ? (value - done) / (sistem - done) : 1, last: unit === "kar" ? null : sum(weeksOfMonth(yearBefore(m.key)), ([i, f]) => (i < N ? seriesOf(sel, unit).v[i] : weekly(sel, unit)[i - N]) * f), target: unit === "kar" ? null : targetOf(sel, unit, m.i, what.byCalendar) }
  }))
  /** Bir ailenin düzeltmesiz ayları (hedef hesabı için) */
  const monthsRaw = (sel, family, unit) => { const v = raw({ ...sel, family }, unit).get(FAMILIES.indexOf(family)); return MONTHS.map((m) => actual({ ...sel, family }, unit, m.key) + sum(weeksOfMonth(m.key), ([i, q]) => (i >= N && v ? v[i - N] * q : 0))) }
  /** Hızlı toplam: { mid, last, yoy, target, gap } (aralıksız) */
  const sums = (sel = {}, unit = "lira", m = 12) => once(`s${m}${unit}${selKey(sel)}`, () => { const a = months(sel, unit).slice(0, m), mid = sum(a, (x) => x.value), last = sum(a, (x) => x.last), target = sum(a, (x) => x.target); return { mid, last, yoy: last ? mid / last - 1 : null, target, gap: mid - target } })
  const pathSums = (sel, unit, m) => once(`q${m}${unit}${selKey(sel)}`, () => {
    const s = sums(sel, unit, m), r = run(sel, unit), w = new Float64Array(H), inn = new Set(MONTHS.slice(0, m).map((x) => x.key)), done = sum(months(sel, unit).slice(0, m), (x) => x.done)
    for (let i = 0; i < H; i++) w[i] = sum(SPLIT[N + i], ([k, f]) => (inn.has(k) ? f : 0))
    const all = Float64Array.from(r.paths, (p) => { let x = 0; for (let i = 0; i < H; i++) x += p[i] * w[i]; return x }).sort(), c = (s.mid - done) / ((all[PATHS / 2] + all[PATHS / 2 - 1]) / 2)
    return all.map((x) => done + x * c)
  })
  /** Kahraman rakam: { mid, lo, hi, last, yoy, target, gap, odds (hedefi aşma olasılığı), width (yarı aralık / orta) } */
  const total = (sel = {}, unit = "lira", m = 12) => once(`t${m}${unit}${selKey(sel)}`, () => { const s = sums(sel, unit, m), a = pathSums(sel, unit, m), lo = a[PATHS * 0.1], hi = a[PATHS * 0.9 - 1]; return { ...s, lo, hi, width: (hi - lo) / 2 / s.mid, odds: a.filter((x) => x >= s.target).length / PATHS } })
  /** Dört ölçü bir arada: { ton, lira, kar, marj } */
  const measures = (sel = {}, m = 12) => { const ton = sums(sel, "ton", m).mid, lira = sums(sel, "lira", m).mid, kar = sums(sel, "kar", m).mid; return { ton, lira, kar, marj: kar / lira } }
  /** Son 13 hafta (ton) geçen yılın aynı haftalarına göre */
  const pulse = (sel = {}) => pulseOf(sel)

  /** Tayf: hafta başına katmanlar; üst üste toplamı tam olarak `weekly`. [{ key, label, v[H] (işaretli) }] */
  const layers = (sel = {}, unit = "lira") => once(`l${unit}${selKey(sel)}`, () => {
    const p = at(N), out = PARTS.map(([key, label]) => ({ key, label, v: new Array(H).fill(0) })), d = new Float64Array(L), KW = byWeek(unit)
    for (const c of pick(sel)) { const x = CELLS[c], ref = unit === "ton" ? 0.001 : ITEMS[x.pi].lira
      for (let i = 0; i < H; i++) {
        const j = c * H + i, k = KW[x.fi * H + i]
        for (let q = 0; q < L; q++) d[q] = p.parts[j * L + q]
        d[6] += Math.log(k)
        if (unit !== "ton") { const s = Math.log(1 - p.off[j]); d[5] += s; d[4] += Math.log(p.net[j] / ref) - s }
        const v0 = Math.exp(d[0]) * ref, v1 = p.kg[j] * k * (unit === "ton" ? 0.001 : p.net[j]), m = logMean(v1, v0)
        out[0].v[i] += v0; for (let q = 1; q < L; q++) out[q].v[i] += d[q] * m
      } }
    return out
  })
  /** Köprü: geçen yıldan bu tahmine ne değişti. [{ key, label, v }] ilk öğe geçen yıl, son öğe tahmin; aradakilerin toplamı tam fark */
  const bridge = (sel = {}, unit = "lira", m = 12) => once(`b${m}${unit}${selKey(sel)}`, () => {
    const p = at(N), t = sums(sel, unit, m), inn = new Set(MONTHS.slice(0, m).map((x) => x.key)), g = { egilim: 0, takvim: 0, fiyat: 0, kampanya: 0, duzeltme: 0 }, KW = byWeek(unit)
    for (let i = 0; i < H; i++) { const w = sum(SPLIT[N + i], ([k, f]) => (inn.has(k) ? f : 0)); if (!w || i >= 52) continue
      for (const c of pick(sel)) { const x = CELLS[c], j = c * H + i, b = N + i - 52, u0 = unit === "ton" ? 0.001 : NET[x.pi][b], k = KW[x.fi * H + i], v1 = p.kg[j] * k * (unit === "ton" ? 0.001 : p.net[j]), o = pastParts(c, b), a = p.parts.subarray(j * L, j * L + L), z = w * logMean(v1, x.kg[b] * u0)
        g.egilim += z * (a[1] - o[1]); g.takvim += z * (a[3] - o[3]); g.fiyat += z * (a[4] - o[4]); g.kampanya += z * (a[5] - o[5]); g.duzeltme += z * (a[6] + Math.log(k))
        if (unit !== "ton") { const s = Math.log(1 - p.off[j]), s0 = Math.log(1 - 0.08 * ITEMS[x.pi].promo[b]); g.kampanya += z * (s - s0); g.fiyat += z * (Math.log(p.net[j] / u0) - s + s0) } } }
    const name = { egilim: "Talep", takvim: "Takvim", fiyat: "Fiyat", kampanya: "Kampanya", duzeltme: "Düzeltme" }
    return [{ key: "gecen", label: "Geçen yıl", v: t.last }, ...Object.entries(g).filter(([k, v]) => k !== "duzeltme" || Math.abs(v) > 1e-9).map(([key, v]) => ({ key, label: name[key], v })), { key: "diger", label: "Kalan", v: t.mid - t.last - sum(Object.values(g)) }, { key: "tahmin", label: "Tahmin", v: t.mid }]
  })

  /** Ürün satırları: { code, name, family, value, last, yoy, lo, hi, width, share, pulse, esneklik } */
  const products = (unit = "lira", m = 12, region) => once(`pr${m}${unit}${region ?? ""}`, () => { const all = sums({ region }, unit, m).mid; return PRODUCTS.map((p) => { const sel = { code: p.code, region }, t = total(sel, unit, m); return { ...p, ...t, value: t.mid, share: t.mid / all, pulse: pulse(sel), esneklik: elastic(sel) } }) })
  const families = (unit = "lira", m = 12, region) => once(`fa${m}${unit}${region ?? ""}`, () => { const all = sums({ region }, unit, m).mid; return FAMILIES.map((family) => { const t = total({ family, region }, unit, m); return { family, ...t, value: t.mid, share: t.mid / all, pulse: pulse({ family, region }) } }) })
  const regions = (unit = "lira", m = 12, sel = {}) => once(`re${m}${unit}${selKey(sel)}`, () => { const all = sums(sel, unit, m).mid; return REGIONS.map((region) => { const t = total({ ...sel, region }, unit, m); return { region, ...t, value: t.mid, share: t.mid / all, pulse: pulse({ ...sel, region }) } }) })
  /** Kabartma: 21 × 7 hücre. index: ürünün bölge payı / bölgenin genel payı (1: ortalama) */
  const grid = (unit = "lira", m = 12) => once(`g${m}${unit}`, () => { const all = sums({}, unit, m).mid; return PRODUCTS.flatMap((p) => { const own = sums({ code: p.code }, unit, m).mid; return REGIONS.map((region) => { const sel = { code: p.code, region }, s = sums(sel, unit, m); return { code: p.code, name: p.name, family: p.family, region, value: s.mid, last: s.last, yoy: s.yoy, pulse: pulse(sel), index: s.mid / own / (sums({ region }, unit, m).mid / all) } }) }) })

  const elastic = (sel) => { const cs = pick(sel), w = cs.map((c) => { const v = CELLS[c].kg; let s = 0; for (let i = N - 52; i < N; i++) s += v[i]; return s }); return sum(cs, (c) => learned(c).esneklik * w[cs.indexOf(c)]) / sum(w) }
  /** Fiyat eğrisi (52 hafta): { esneklik, price (bugünkü ₺/kg), points: [{ p: −0,2…0,3, ton, lira, kar }], best: { lira, kar } }. Küre p'yi sürükler. */
  const curve = (sel) => once(`c${selKey(sel)}`, () => {
    const pr = at(N), T = byWeek("ton"), M = byWeek("lira"), P = byWeek("kar"), rows = pick(sel).map((c) => { let t = 0, l = 0, k = 0; for (let i = 0; i < 52; i++) { const j = c * H + i, o = CELLS[c].fi * H + i, q = pr.kg[j], m = q * pr.net[j] * M[o]; t += q * T[o]; l += m; k += m - q * (pr.net[j] - pr.cost[j]) * P[o] } return { t, l, k, b: learned(c).esneklik } })
    const points = Array.from({ length: 51 }, (_, i) => { const p = -0.2 + i / 100, o = { p, ton: 0, lira: 0, kar: 0 }; for (const r of rows) { const q = (1 + p) ** r.b * Math.exp(-bend(r.b) * p * p); o.ton += (r.t * q) / 1000; o.lira += r.l * q * (1 + p); o.kar += r.l * q * (1 + p) - r.k * q } return o })
    const top = (k) => points.reduce((a, b) => (b[k] > a[k] ? b : a))
    return { esneklik: elastic(sel), price: sum(rows, (r) => r.l) / sum(rows, (r) => r.t), points, now: points[20], best: { lira: top("lira"), kar: top("kar") } }
  })

  /** Takvim ve olay taşları tek sırada: { id, kind: "takvim" | "kampanya" | "zam", week (mutlak), len, label, fixed, past, ev, stone } */
  const stones = (from = 0, to = N + H) => [...STONES.map((s) => ({ ...s, kind: "takvim", past: s.week + s.len < N, stone: s })), ...(what.events ?? []).map((e) => { const week = weekIndex(e.date); return { id: e.id, kind: e.kind, week, len: e.len, label: e.name, past: week < N, ev: e } })].filter((s) => s.week + s.len > from && s.week < to).sort((a, b) => a.week - b.week)
  /** Olayın net etkisi (olaysız dünyaya göre, kilitler yok sayılır): { ton, lira, kar } */
  const effect = (id) => once(`e${id}`, () => { const e = what.events.find((x) => x.id === id); if (!e) return null; const free = { ...what, held: undefined }, o = worldOf({ ...free, events: what.events.filter((x) => x.id !== id) }), sel = { code: e.code, family: e.family, region: e.region }, a = worldOf(free).measures(sel), b = o.measures(sel); return { ton: a.ton - b.ton, lira: a.lira - b.lira, kar: a.kar - b.kar } })
  /** Bayramın etkisi: { key, label, v (o haftalarda kaybedilen, eksi), pct, from, to, week, len } sıradaki tekrarı için */
  const holiday = (key, sel = {}, unit = "lira") => once(`h${key}${unit}${selKey(sel)}`, () => {
    const s = STONES.find((x) => x.key === key && x.week + x.len > N); if (!s) return null
    const p = at(N), cal = calendar(what.shift), q = CAL.indexOf(key), KW = byWeek(unit); let v = 0, all = 0
    for (const c of pick(sel)) { const b = learned(c)[key]; for (let i = Math.max(0, Math.floor(s.week) - N); i < Math.min(H, Math.ceil(s.week + s.len) - N); i++) { const j = c * H + i, x = p.kg[j] * KW[CELLS[c].fi * H + i] * unitOf(p, c, j, unit), g = 1 - Math.exp(-b * cal[(N + i) * CAL.length + q]); v += x * g; all += x * (1 - g) } }
    return { key, label: CAL_NAME[key], v, pct: v / all, from: s.from, to: s.to, week: s.week, len: s.len }
  })
  /** Hedef çizgisi: haftalık, bugünden ileri */
  const goal = (sel = {}, unit = "lira") => once(`o${unit}${selKey(sel)}`, () => { const b = worldOf(BASELINE), w = b.weekly(sel, unit), m = b.months(sel, unit), t = months(sel, unit); return w.map((v, i) => sum(SPLIT[N + i], ([k, f]) => { const q = MONTH_AT.get(k); return q === undefined ? v * f : (v * f * t[q].target) / m[q].value })) })
  /** Hücreye yazılan değerin çarpanı: editCell(ay, aile, factorFor(ay, aile, değer, birim), neden) */
  const factorFor = (month, family, value, unit) => { const m = months({ family }, unit)[MONTH_AT.get(month)]; return (value - m.done) / Math.max(1e-9, m.sistem - m.done) }
  /** Plan defteri: ay × aile. [{ ...ay, cells: [{ family, value, sistem, target, gap, last, edit }], value, target, gap }] */
  const ledger = (unit = "lira") => once(`d${unit}`, () => { const fs = FAMILIES.map((f) => months({ family: f }, unit)), all = months({}, unit); return all.map((m, i) => ({ ...m, gap: m.value - m.target, cells: FAMILIES.map((family, q) => { const c = fs[q][i]; return { family, value: c.value, sistem: c.sistem, done: c.done, target: c.target, gap: c.value - c.target, last: c.last, edit: what.cells?.[`${m.key}|${family}`] ?? null } }) })) })

  const api = { what, raw, weekly, run, months, monthsRaw, sums, total, measures, pulse, layers, bridge, products, families, regions, grid, curve, stones, effect, holiday, goal, factorFor, ledger, aheadOf, once, project: at }
  return api
}
const pulses = new Map()
const pulseOf = (sel) => { const key = selKey(sel); if (!pulses.has(key)) { const { v } = seriesOf(sel, "ton"); pulses.set(key, sum(v.slice(N - 13)) / sum(v.slice(N - 65, N - 52)) - 1) } return pulses.get(key) }

const goals = new Map()
/** Hedef: sistemin yıllık tahmini × aile hedefi, geçen yılın bayram takvimine göre aylara dağıtılmış (bayram kayınca aylık açık doğar) */
function targetOf(sel, unit, i, byCalendar = false) {
  const key = `${unit}${byCalendar}${selKey(sel)}`
  if (!goals.has(key)) {
    const out = new Float64Array(12), a = worldOf(BASELINE), b = worldOf({ ...BASELINE, shift: { kurban: -KURBAN.days, ramazan: -KURBAN.days, once: -KURBAN.days, bayram: -KURBAN.days } })
    for (const family of FAMILIES) {
      if (!inFamily(sel, family)) continue
      const A = a.monthsRaw(sel, family, unit), S = byCalendar ? A : b.monthsRaw(sel, family, unit), q = (sum(A) / sum(S)) * (1 + STRETCH[family])
      for (let m = 0; m < 12; m++) out[m] += S[m] * q
    }
    goals.set(key, out)
  }
  return goals.get(key)[i]
}
