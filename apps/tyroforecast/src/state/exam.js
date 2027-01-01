// İsabet: geçmişe dönüp tahmin ettir, gerçekle karşılaştır. Düzeltmeler (fixes) sınava da girer, yani isabeti gerçekten değiştirir.
import { sum } from "@tyro/ui"
import { ALL, N } from "../ufuk/calendar.js"
import { PRODUCTS, seriesOf } from "../ufuk/data.js"

const miss = (r, k = 1) => { let e = 0; for (let i = 0; i < r.actual.length; i++) e += Math.abs(r.actual[i] - r.run.mid[i] * k); return e }
export const ROUNDS = 6, SPAN = 13, STEP = 8
/** Sınavların çıkış haftaları, yeniden eskiye */
export const STARTS = Array.from({ length: ROUNDS }, (_, q) => N - SPAN - q * STEP)

/** Tek sınav: `at` haftasından h hafta. { at, date, h, run, actual, sum: { tahmin, gercek }, isabet (1 − mutlak hata payı), sapma, kapsama } */
export function exam(w, sel = {}, unit = "ton", at = STARTS[0], h = SPAN) {
  return w.once(`x${at}${h}${unit}${JSON.stringify(sel)}`, () => {
    const run = w.run(sel, unit, at, h), actual = seriesOf(sel, unit).v.slice(at, at + h), n = actual.length, g = sum(actual), t = sum(run.mid.slice(0, n))
    return { at, date: ALL[at], h, run, actual, sum: { tahmin: t, gercek: g }, isabet: 1 - miss({ actual, run }) / g, sapma: t / g - 1, kapsama: actual.filter((y, i) => y >= run.lo[i] && y <= run.hi[i]).length / n }
  })
}
/** Altı sınavın toplamı, seçim için: { isabet, sapma (+ fazla tahmin), kapsama, rounds: exam[] } */
export const score = (w, sel = {}, unit = "ton") => w.once(`y${unit}${JSON.stringify(sel)}`, () => {
  const rounds = STARTS.map((at) => exam(w, sel, unit, at)), g = sum(rounds, (r) => r.sum.gercek)
  return { rounds, isabet: sum(rounds, (r) => r.isabet * r.sum.gercek) / g, sapma: sum(rounds, (r) => r.sum.tahmin) / g - 1, kapsama: sum(rounds, (r) => r.kapsama) / rounds.length }
})
/** Hedef tahtası: 21 ürün, iyiden kötüye. { code, name, family, isabet, sapma, kapsama, fix (uygulanmış ln düzeltme) } + genel */
export const board = (w) => w.once("board", () => {
  const rows = PRODUCTS.map((p) => { const { rounds, ...s } = score(w, { code: p.code }); return { ...p, ...s, series: rounds.map((r) => r.isabet), fix: w.what.fixes?.[p.code] ?? 0 } }).sort((a, b) => b.isabet - a.isabet)
  return { rows, all: score(w), byProduct: sum(rows, (r) => r.isabet * w.sums({ code: r.code }, "ton").mid) / w.sums({}, "ton").mid }
})
/** Ürün için altı sınavın hatasını en aza indiren düzeltme. { push, before, after, sapma } (after: düzeltmeyle altı sınavın isabeti) */
export const bestFix = (w, code) => w.once(`f${code}`, () => {
  const s = score(w, { code }), had = w.what.fixes?.[code] ?? 0, g = sum(s.rounds, (r) => r.sum.gercek)
  const err = (d) => sum(s.rounds, (r) => miss(r, Math.exp(d))) / g
  let best = 0
  for (let q = -40; q <= 40; q++) if (err(q / 100) < err(best) - 1e-9) best = q / 100
  return { code, push: had + best, before: s.isabet, after: 1 - err(best), sapma: s.sapma }
})
/** Düzeltilince en çok kazanacak üç ürün (uygulanmış olanlar düşer): [{ ...ürün, push, before, after, sapma }] */
export const fixesOf = (w) => w.once("fixes", () => board(w).rows.slice(-8).map((r) => ({ ...r, ...bestFix(w, r.code) })).filter((r) => r.after - r.before > 0.008).sort((a, b) => b.after - b.before - (a.after - a.before)).slice(0, 3))
/** Geçen yıl tutturduk mu: 52 hafta önce çıkan tahmin ve gerçek */
export const lastYear = (w, sel = {}, unit = "lira") => exam(w, sel, unit, N - 52, 52)
