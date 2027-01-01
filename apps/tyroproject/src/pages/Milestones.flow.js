// Nehrin biçimi: her proje bir akıntı, kalınlığı o haftaki iş. Taşlar kendi akıntısının ortasında durur.
// Eksenler: x zaman boyunca, u nehrin enine. Telefonda ikisi yer değiştirir (nehir aşağı akar), geometri aynı kalır.
import { clamp, linear, rng, sum } from "@tyro/ui"
import { FIRST, LAST } from "../state/index.js"

export const STEP = 0.5
const N = Math.round((LAST - FIRST + 4) / STEP) + 1
export const weekAt = (i) => FIRST - 2 + i * STEP
const slot = (w) => clamp((w - FIRST + 2) / STEP, 0, N - 1)
/** Örneklenmiş diziden ara değer */
export const read = (a, w) => { const x = slot(w), i = Math.floor(x), t = x - i; return a[i] + ((a[Math.min(N - 1, i + 1)]) - a[i]) * t }
const blur = (a, r) => { const out = new Float32Array(N); for (let i = 0; i < N; i++) { let z = 0, k = 0; for (let j = -r * 2; j <= r * 2; j++) { const q = Math.exp(-0.5 * (j / r) ** 2); z += a[clamp(i + j, 0, N - 1)] * q; k += q } out[i] = z / k } return out }

const cache = new WeakMap()
/** D → { lanes: [{ pr, y (orta), h (yarı kalınlık) }], top, bottom, peak } hepsi birimsiz; ölçek çizimde verilir */
export function flow(D) {
  if (cache.has(D)) return cache.get(D)
  const list = D.projects().map((p) => {
    const stones = p.stones, a = p.w0, b = Math.max(p.w1, stones.at(-1).d / 7), raw = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      const w = weekAt(i), on = clamp((w - a + 1.5) / 3, 0, 1) * clamp((b + 2.2 - w) / 3, 0, 1)
      raw[i] = on * (1.05 + 0.95 * Math.sqrt(sum(D.segsIn(p.id).filter((x) => w >= x.w && w < x.w + x.n), (x) => x.pct) / 320))
    }
    return { pr: p.id, a, h: blur(raw, 3) }
  }).sort((x, y) => x.a - y.a)
  // En eskiler ortada, sonradan başlayanlar iki kıyıdan katılır
  const order = []
  list.forEach((l, i) => (i % 2 ? order.push(l) : order.unshift(l)))
  const total = new Float32Array(N)
  for (const l of order) for (let i = 0; i < N; i++) total[i] += l.h[i]
  const cum = Float32Array.from(total, (t) => -t / 2), top = Float32Array.from(cum), bottom = Float32Array.from(total, (t) => t / 2)
  const lanes = order.map((l) => { const y = new Float32Array(N), h = new Float32Array(N); for (let i = 0; i < N; i++) { y[i] = cum[i] + l.h[i] / 2; h[i] = l.h[i] / 2; cum[i] += l.h[i] } return { pr: l.pr, y, h } })
  const out = { lanes, by: new Map(lanes.map((l) => [l.pr, l])), top, bottom, peak: Math.max(...total) }
  cache.set(D, out)
  return out
}

/** Çizim ölçüleri. L: zaman boyu, C: en, span: [a, b] hafta, pad: { a, b (boyuna), t, b2 (enine) } */
export function layout(F, { L, C, span, pad }) {
  const x = linear(span, [pad.a, L - pad.b]), room = C - pad.t - pad.b2, k = Math.min(room / F.peak, 46), swing = Math.min(30, (C - pad.t - pad.b2) * 0.05)
  const mid = (w) => pad.t + room / 2 + swing * Math.sin((4 - w) / 7.5)
  return { L, C, x, k, span, pad, per: x(1) - x(0), at: (pr, w) => mid(w) + read(F.by.get(pr).y, w) * k, half: (pr, w) => read(F.by.get(pr).h, w) * k, mid, top: (w) => mid(w) + read(F.top, w) * k, bottom: (w) => mid(w) + read(F.bottom, w) * k }
}

const shapes = new Map()
/** Taşın kendi biçimi: adından tohumlanan çakıl. → [[cos, sin, yarıçap çarpanı]…] */
export function pebble(id) {
  if (!shapes.has(id)) {
    const r = rng(`tas:${id}`), a = r.between(0.03, 0.09), b = r.between(0.02, 0.05), p = r.between(0, 6.28), q = r.between(0, 6.28), flat = r.between(0.8, 0.92), tilt = r.between(-0.4, 0.4)
    shapes.set(id, { pts: Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * 2 * Math.PI, m = 1 + a * Math.cos(2 * t + p) + b * Math.cos(3 * t + q), px = Math.cos(t) * m, py = Math.sin(t) * m * flat; return [px * Math.cos(tilt) - py * Math.sin(tilt), px * Math.sin(tilt) + py * Math.cos(tilt)] }), specks: Array.from({ length: 7 }, () => [r.between(-0.6, 0.6), r.between(-0.5, 0.5), r.between(0.03, 0.08)]), vein: r.between(-0.5, 0.5) })
  }
  return shapes.get(id)
}
/** Taşın iriliği: aşamanın işi kadar; son taş (yayın) hep iri */
export function heft(D, t) {
  const h = sum(D.segsIn(t.pr).filter((x) => x.k === t.k), (x) => x.pct * x.n)
  return 0.62 + 0.38 * clamp(Math.sqrt(h) / 46, 0, 1)
}
/** T gününde taş nerede duruyordu: o güne kadar verilmiş son söz */
export const promiseAt = (t, T) => t.trail.reduce((d, x) => (x.at == null || x.at <= T ? x.d : d), t.trail[0].d)
