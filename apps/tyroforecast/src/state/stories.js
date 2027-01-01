// TYRO'nun gördükleri: hepsi dünyadan hesaplanır, hiçbiri yazılı değildir. Metin ve düğme insights.jsx'te.
import { sum } from "@tyro/ui"
import { ALL, KURBAN, MONTHS, N, SPLIT, aheadOf, weekIndex } from "../ufuk/calendar.js"
import { PRODUCTS, seriesOf } from "../ufuk/data.js"
import { worldOf } from "./world.js"

/** En hızlı düşen ürün × bölge: { code, name, family, region, pulse (13 hafta, ton), lost (₺, geçen yıla göre), when (kampanya için hafta) } */
export const falling = (w) => w.once("dusen", () => {
  const all = w.sums({}).mid, c = w.grid().filter((x) => x.last > all * 0.001).reduce((a, b) => (b.pulse < a.pulse ? b : a)), { v } = seriesOf({ code: c.code, region: c.region })
  return { ...c, lost: sum(v.slice(N - 13)) - sum(v.slice(N - 65, N - 52)), when: bestWeek(w, { code: c.code, region: c.region }) }
})
const kin = (code) => PRODUCTS.find((p) => p.code === code)?.family, clash = (a, b) => a && b && a !== b
/** Olay seçimdeki satışa dokunuyor mu (ailesi, ürünü, bölgesi tutuyor mu) */
export const touches = (e, sel) => !e || !(clash(e.region, sel.region) || clash(e.code, sel.code) || clash(e.family ?? kin(e.code), sel.family ?? kin(sel.code)))
const shut = (w, i) => SPLIT[N + i].every(([k]) => w.what.held?.[k])
/** Kampanyanın en çok satış ekleyeceği boş başlangıç: önümüzdeki 26 hafta, seçime dokunan kampanyanın üstüne binmez, kilitli aya düşmez (mutlak hafta) */
export function bestWeek(w, sel, len = 3) {
  const v = w.weekly(sel, "ton"), full = w.what.events.filter((e) => e.kind === "kampanya" && touches(e, sel)).map((e) => { const a = weekIndex(e.date) - N; return [a, a + e.len] })
  let best = 2, top = 0
  for (let i = 2; i < 26; i++) { if (full.some(([a, b]) => i < b && i + len > a) || shut(w, i)) continue; const s = sum(v.slice(i, i + len)); if (s > top) { top = s; best = i } }
  return N + best
}
/**
 * Kurban'ın öne kayması: aynı plan, bayram geçen yılın tarihinde olsaydı ne olurdu?
 * { next, prev, days (−11), week (mutlak), peak: { date, was, weeks }, months: [{ key, diff ₺ }], up, down, moved (yer değiştiren ₺) }
 */
export const kurban = (w, sel = {}) => w.once(`kurban${JSON.stringify(sel)}`, () => {
  const free = { ...w.what, held: undefined }, n = worldOf(free), o = worldOf({ ...free, shift: { kurban: -KURBAN.days } }), a = n.months(sel), b = o.months(sel), months = a.map((m, i) => ({ key: m.key, date: m.date, diff: m.value - b[i].value }))
  const top = (x) => { const v = x.weekly(sel), r = v.slice(1, 50).map((_, i) => v[i] + v[i + 1] + v[i + 2]); return N + r.indexOf(Math.max(...r)) + 1 }, p = top(n), q = top(o)
  return { ...KURBAN, week: w.stones(N).find((s) => s.stone?.key === "kurban")?.week, peak: { week: p, date: ALL[p], was: ALL[q], weeks: p - q }, months, up: months.reduce((x, y) => (y.diff > x.diff ? y : x)), down: months.reduce((x, y) => (y.diff < x.diff ? y : x)), moved: sum(months, (m) => Math.max(0, m.diff)) }
})
/** Zam fırsatı: fiyata en az duyarlı ürün; %5 zammın etkisi. { code, name, family, esneklik, pct, lira, kar, ton (fark) } */
export const hike = (w, pct = 0.05) => w.once(`zam${pct}`, () => PRODUCTS.map((p) => { const c = w.curve({ code: p.code }), a = c.now, b = c.points[20 + Math.round(pct * 100)]; return { ...p, esneklik: c.esneklik, pct, lira: b.lira - a.lira, kar: b.kar - a.kar, ton: b.ton - a.ton } }).reduce((a, b) => (b.esneklik > a.esneklik ? b : a)))
/** Belirsizliği en yüksek ürün: { …ürün satırı, width } */
export const riskiest = (w) => w.once("risk", () => w.products("lira", 12).reduce((a, b) => (b.width > a.width ? b : a)))
/** En hızlı büyüyen ürün × bölge */
export const rising = (w) => w.once("artan", () => { const all = w.sums({}).mid; return w.grid().filter((x) => x.last > all * 0.001).reduce((a, b) => (b.pulse > a.pulse ? b : a)) })
/** Hedefin en çok altında kalan ay × aile: { key, date, family, gap, value, target } */
export const widestGap = (w, unit = "lira") => w.once(`acik${unit}`, () => w.ledger(unit).flatMap((m) => m.cells.map((c) => ({ key: m.key, date: m.date, ...c }))).reduce((a, b) => (b.gap < a.gap ? b : a)))
export { MONTHS, aheadOf }
