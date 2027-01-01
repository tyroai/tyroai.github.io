// Mevsim çarkı: yılın 52 dilimi, her aile bir halka; geçmiş yıllar gerçek, bu yılın kalanı ve gelecek yıl tahmin.
import { DAY, sum, today } from "@tyro/ui"
import { ALL, N, STONES, T } from "../ufuk/calendar.js"
import { FAMILIES, PRODUCTS, seriesOf } from "../ufuk/data.js"

const frac = (d) => (d - new Date(d.getFullYear(), 0, 1)) / (new Date(d.getFullYear() + 1, 0, 1) - new Date(d.getFullYear(), 0, 1))
/** Çarkın yılları: [{ year, ahead: tahmin içeriyor mu }] */
export const YEARS = [...new Set(ALL.map((d) => d.getFullYear()))].map((year) => ({ year, days: ALL.filter((d) => d.getFullYear() === year).length, ahead: new Date(year + 1, 0, 1) > ALL[N + 1] })).filter((y) => y.days > 40).map(({ year, ahead }) => ({ year, ahead }))
/** Küre: bugünün çarktaki yeri (0…1), yılı ve dilimi */
export const HERE = { year: today().getFullYear(), at: frac(today()), slot: Math.min(51, Math.floor(frac(today()) * 52)) }
/** Yılın 52 diliminin haftalık ortalaması; ölçülmemiş dilim null. Mutlak hafta: slotWeek(year, slot) */
export const slotWeek = (year, slot) => { const d = +new Date(year, 0, 1) + (slot + 0.5) * (365 / 52) * DAY; const i = Math.floor((d - +ALL[0]) / (7 * DAY)); return i >= 0 && i < T ? i : null }
export const slotDate = (year, slot) => new Date(year, 0, 1 + Math.round((slot * 365) / 52))
const lineOf = (w, sel, unit) => w.once(`line${unit}${JSON.stringify(sel)}`, () => [...seriesOf(sel, unit).v, ...w.weekly(sel, unit)])
/** Halkalar: [{ family, byYear: { 2026: number|null[52] }, mean (bütün dilimlerin ortalaması), peak: { slot, v } (son tam yıl ya da tahmin) }] */
export const rings = (w, unit = "ton", sel = {}) => w.once(`rings${unit}${JSON.stringify(sel)}`, () => FAMILIES.map((family) => {
  const line = lineOf(w, { ...sel, family }, unit), soft = (i) => ((line[i - 1] ?? line[i]) + 2 * line[i] + (line[i + 1] ?? line[i])) / 4
  const byYear = Object.fromEntries(YEARS.map(({ year }) => [year, Array.from({ length: 52 }, (_, s) => { const i = slotWeek(year, s); return i === null ? null : soft(i) })])), all = Object.values(byYear).flat().filter((x) => x !== null), cur = byYear[HERE.year].map((v) => v ?? 0), top = Math.max(...cur)
  return { family, byYear, mean: sum(all) / all.length, peak: { slot: cur.indexOf(top), v: top } }
}))
/** Çentikler: Ramazan ve bayramlar { id, key, label, year, a, b (0…1), from, to } */
export const notches = (year) => STONES.filter((s) => s.year === year && s.key !== "yilbasi").map((s) => ({ ...s, a: frac(s.from), b: frac(s.to) }))
/** Seçilen dilimde öne çıkan ürünler: value ve lift (o haftanın yıllık ortalamaya oranı), lift'e göre sıralı */
export const topOf = (w, year, slot, unit = "ton") => { const i = slotWeek(year, slot); if (i === null) return []; return PRODUCTS.map((p) => { const line = lineOf(w, { code: p.code }, unit), own = YEARS.length && Array.from({ length: 52 }, (_, s) => slotWeek(year, s)).filter((x) => x !== null).map((x) => line[x]); return { ...p, value: line[i], lift: line[i] / (sum(own) / own.length), ahead: i >= N } }).sort((a, b) => b.lift - a.lift) }
