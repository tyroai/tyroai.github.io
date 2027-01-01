// Levhanın hareketi: iğneler yaylıdır, lambalar açılır ve söner, ışık iğnelere düşer, dağ gölge bırakır. Ekrandan habersizdir.
import { around, at, FLOOR, HQ, pins, STEPS, sunward } from "./pins.js"
import { clamp } from "@tyro/ui"

const R_HILL = 0.6, R_LIGHT = 1.35
export const OUT = 8 // iğne başına ekrana giden sayı: boy, ışık, ışık yönü (2), gölge, oyuk, sönük, vurgu

export class Field {
  constructor(sun) {
    const b = (this.b = pins(sun.phone)), n = b.n
    this.h = new Float32Array(n).fill(FLOOR + 0.1); this.v = new Float32Array(n); this.hill = new Float32Array(n); this.lift = new Float32Array(100); this.dim = new Float32Array(100); this.pit = new Float32Array(100)
    this.wait = Float32Array.from({ length: n }, (_, i) => Math.hypot(b.px[i] - HQ.x, b.py[i] - HQ.y) / 9)
    this.out = new Float32Array(n * OUT); this.slope = STEPS.map((k) => k * 0.079 * sun.slope); this.sunIdx = sunward(b, sun.to)
    this.L = []; this.rings = []; this.age = 0; this.still = false; this.push = new Float32Array(n)
  }
  /** Lambalar değişince (açılan bayi, bayi gözü) seyrek ışık listesi yeniden kurulur; süren hareket korunur */
  setLamps(list) {
    const old = new Map(this.L.map((l) => [l.id, l]))
    this.L = list.map((l) => {
      const was = old.get(l.id), hill = [], light = []
      around(this.b, l.x, l.y, R_LIGHT, (i, d, dx, dy) => {
        if (d < R_HILL) hill.push(i, Math.exp(-(d * d) / 0.058))
        const w = 1 / (1 + (d / 0.17) ** 2) - 1 / (1 + (R_LIGHT / 0.17) ** 2), s = Math.max(d, 0.05)
        light.push(i, w, (-dx / s) * w, (-dy / s) * w)
      })
      return { ...l, hill: Float32Array.from(hill), light: Float32Array.from(light), pin: at(this.b, l.tx, l.ty), h: was?.h ?? 0, hv: 0, g: was?.g ?? 0, r: was?.r ?? 0, on: was?.on ?? 0, flash: 0, base: was?.base ?? 0, dim: was?.dim ?? 0 }
    })
    this.still = false
  }
  ring(x, y, amp = 1) { this.rings.push({ x, y, amp, t: 0 }); this.still = false }
  /** İmleç levhaya basar: iğneler iner, bırakınca geri gelir (iğne tablosu gibi) */
  press(p) { this.push.fill(0); if (p) around(this.b, p.x, p.y, p.r * 2.4, (i, d) => { this.push[i] = p.deep * Math.exp(-(d * d) / (p.r * p.r)) }); this.still = false }

  /** want: { h, g, r (lamba dizileri), on (lamba açık mı), pit (il derinliği), dimOf(il), lampDim(lamba), hover (il), pick (lamba), calm } */
  step(dt, want) {
    const { b, h, v, hill, L, out } = this, n = b.n, ease = (k) => (want.calm ? 1 : 1 - Math.exp(-dt * k))
    this.age += dt
    let move = 0
    const go = (o, k, to, rate) => { const d = to - o[k]; if (Math.abs(d) < 5e-4) { o[k] = to; return } o[k] += d * ease(rate); move = Math.max(move, Math.abs(d)) }
    for (let p = 1; p <= 81; p++) { go(this.pit, p, want.pit[p], 5); go(this.dim, p, want.dimOf(p), 7); go(this.lift, p, want.hover === p ? 0.05 : 0, 12) }

    hill.fill(0)
    const E = out; for (let i = 0; i < n; i++) { const o = i * OUT; E[o + 1] = E[o + 2] = E[o + 3] = 0 }
    L.forEach((l, k) => {
      const on = want.on[k] ? 1 : 0, bright = 1 - this.dim[l.plate] * 0.96
      if (on && !l.on && this.age > 0.2 && !want.calm) { l.flash = 1; this.ring(l.x, l.y, want.soft ? 0.35 : 1); want.born?.(l) }
      l.on = on
      if (want.calm) { l.h = on * want.h[k]; l.hv = 0 } else { l.hv += (150 * (on * want.h[k] - l.h) - 17 * l.hv) * dt; l.h += l.hv * dt; move = Math.max(move, Math.abs(l.hv) * 0.2, Math.abs(on * want.h[k] - l.h)) }
      go(l, "g", on * want.g[k], 6); go(l, "r", on * want.r[k], 6)
      l.flash *= Math.exp(-dt * 2.6); if (l.flash > 0.01) move = 1; else l.flash = 0
      go(l, "dim", want.lampDim(k), 7)
      l.lit = (l.g + l.flash * 1.6) * (1 - l.dim * 0.96) * bright
      l.base = l.pin >= 0 ? h[l.pin] : 0
      for (let q = 0; q < l.hill.length; q += 2) hill[l.hill[q]] += l.hill[q + 1] * l.r * (1 - l.dim * 0.7)
      const power = l.lit * (0.35 + 0.9 * Math.max(0, l.h)) * 1.5
      if (power > 0.004) for (let q = 0; q < l.light.length; q += 4) { const o = l.light[q] * OUT; E[o + 1] += l.light[q + 1] * power; E[o + 2] += l.light[q + 2] * power; E[o + 3] += l.light[q + 3] * power }
    })

    this.rings = this.rings.filter((r) => (r.t += dt) < 1.3)
    for (const r of this.rings) { const R = r.t * 2.6; around(b, r.x, r.y, R + 0.3, (i, d) => { const q = (d - R) / 0.1; if (q > -3 && q < 3) v[i] += Math.exp(-q * q) * Math.exp(-d * 1.1) * 11 * r.amp * dt }) }

    let top = 0
    for (let i = 0; i < n; i++) {
      const p = b.plate[i], s = hill[i], late = this.age < this.wait[i] && !want.calm
      const land = s >= 0 ? 0.6 * (1 - Math.exp(-1.15 * s)) : -0.34 * (1 - Math.exp(1.5 * s))
      const pit = this.pit[p] * 0.62 * (1 - Math.exp(-Math.max(0, b.deep[i] - 1) / 1.7))
      const to = late ? FLOOR + 0.1 : (land - pit) * (1 - this.dim[p] * 0.55) - (b.deep[i] === 1 && !b.rim[i] ? 0.022 : 0) + this.lift[p] - this.push[i]
      if (want.calm) { h[i] = to; v[i] = 0 } else { v[i] += (190 * (to - h[i]) - 19 * v[i]) * dt; h[i] += v[i] * dt; const a = Math.abs(v[i]) + Math.abs(to - h[i]) * 4; if (a > top) top = a }
      if (late) top = 1
    }
    for (let i = 0; i < n; i++) {
      const o = i * OUT, y = h[i], S = STEPS.length
      let shade = 0, wide = 0, m = 0
      for (let k = 0; k < S; k++) { const q = this.sunIdx[i * S + k]; if (q >= 0) { const over = h[q] - y - this.slope[k]; if (over > 0) shade = Math.max(shade, Math.min(1, over * (13 - k * 1.4))) } }
      for (let k = 0; k < 6; k++) { const q = b.wide[i * 6 + k]; if (q >= 0) { wide += h[q]; m++ } }
      out[o] = y; out[o + 4] = shade; out[o + 5] = m ? clamp((wide / m - y) * 2.4, -0.4, 1) : 0; out[o + 6] = this.dim[b.plate[i]]; out[o + 7] = this.lift[b.plate[i]] * 20
    }
    this.still = move < 1.5e-3 && top < 2.5e-3 && !this.rings.length
    return !this.still
  }
}
