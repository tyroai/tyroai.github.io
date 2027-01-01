// Dokumanın gövdesi: planı tellere çevirir ve onlara ağırlık verir. Kabaran satır komşularını iter,
// inerken bütün kumaş titreşir. Birim yüzde; ekrana çeviren motor (engine.js).
import { FULL, PROJECT, WEEKS, at } from "../state/index.js"
import { ROWS, personOf, rowOf } from "./layout.js"

const N = ROWS * WEEKS, root = (id) => id.split("~")[0]
const end = (s) => s.w + s.n
const shared = (a, b) => Math.min(end(a), end(b)) - Math.max(a.w, b.w)
/** Taşan satırda teller aralanır, ışık aradan sızar */
export const puff = (v) => 1 + Math.max(0, v - 1) * 0.95
const GAIN = 0.92, REACH = 2.7

export class Body {
  constructor() {
    this.U = new Float32Array(N); this.Uv = new Float32Array(N); this.Ut = new Float32Array(N) // satırın yer değiştirmesi
    this.H = new Float32Array(N); this.Ht = new Float32Array(N) // sıcaklık: taşma payı
    this.V = new Float32Array(N) // doluluk (1 tam)
    this.away = new Float32Array(N); this.awayOff = new Float32Array(N)
    this.strands = []; this.order = []; this.energy = 0
  }

  /**
   * Planı dokut. order: üstten alta satırlar · snap: yaylanmadan · held: elde tutulan parçanın kimliği
   * from: elden bırakılan parça için ekrandaki başlangıç { ...held, ys, wx }
   */
  weave(D, { order = this.order, snap = false, held = null, from = null, fly = true } = {}) {
    this.order = order
    const prev = this.strands, byId = new Map(prev.map((s) => [s.id, s])), byRoot = new Map()
    for (const s of prev) { const k = root(s.id); byRoot.has(k) ? byRoot.get(k).push(s) : byRoot.set(k, [s]) }
    const next = D.s.segs.map((x) => ({ id: x.id, pr: x.pr, k: x.k, skill: x.skill, p: x.p, row: rowOf(x.p), w: x.w, n: x.n, pct: x.pct, h: x.pct, hv: 0, grow: 1, off: new Float32Array(x.n), vel: new Float32Array(x.n), goal: new Float32Array(x.n), puff: new Float32Array(x.n).fill(1), fly: null, held: false }))
    this.stack(D, next)
    const is = (s, q) => q && s.pr === q.pr && s.k === q.k && s.skill === q.skill && s.row === q.row && s.w <= q.w && end(s) >= q.w + q.n
    for (const s of next) {
      s.held = !!held && s.id === held
      const kin = byRoot.get(root(s.id)) ?? [], same = byId.get(s.id)
      const slid = same && same.row === s.row && same.n === s.n && same.w !== s.w // aynı satırda haftası kaydı
      const stay = slid ? null : (same?.row === s.row && shared(same, s) > 0 ? same : null) ?? kin.filter((o) => o.row === s.row && shared(o, s) > 0).sort((a, b) => shared(b, s) - shared(a, s))[0]
      if (snap || !prev.length) s.off.set(s.goal)
      else if (stay && !(from && is(s, from) && s.n === from.n)) {
        for (let j = 0; j < s.n; j++) { const q = Math.min(stay.n - 1, Math.max(0, s.w + j - stay.w)); s.off[j] = stay.off[q]; s.vel[j] = stay.vel[q] }
        s.h = same === stay ? stay.h : s.pct; s.grow = stay.grow; s.fly = same === stay && stay.fly?.to === `${s.row}:${s.w}` ? stay.fly : null
      } else {
        s.off.set(s.goal)
        const src = (same && same.n === s.n ? same : null) ?? kin.filter((o) => shared(o, s) > 0).sort((a, b) => shared(b, s) - shared(a, s))[0] ?? kin.find((o) => o.n === s.n)
        const to = `${s.row}:${s.w}`
        if (from && is(s, from) && s.n === from.n) s.fly = { to, ys: from.ys, wx: from.wx, t: 0, dur: 360, lift: 0 }
        else if (src && fly && !held) { const w0 = same ? src.w : Math.min(Math.max(src.w, s.w), Math.max(src.w, end(src) - s.n)); s.fly = { to, row: src.row, w: w0, off: Float32Array.from({ length: s.n }, (_, j) => src.off[Math.min(src.n - 1, Math.max(0, w0 + j - src.w))]), t: 0, dur: 680, lift: slid ? 0.4 : 1 } } else s.grow = src ? 1 : 0
      }
    }
    this.strands = next
    this.D = D
    this.tension()
    if (snap) { this.U.set(this.Ut); this.H.set(this.Ht); this.Uv.fill(0) }
    this.wake()
    return next
  }
  wake() { this.energy = 1 }

  /** Her hücrede telleri üst üste diz: aynı proje satırda hep aynı sırada durur */
  stack(D, list) {
    const cells = new Map(), lane = new Map()
    for (const s of list) { const k = `${s.row}|${s.pr}`; lane.set(k, Math.min(lane.get(k) ?? 99, s.w)) }
    const rank = (s) => (lane.get(`${s.row}|${s.pr}`) + 40) * 100 + PROJECT.get(s.pr).i
    this.V.fill(0); this.away.fill(0)
    for (const s of [...list].sort((a, b) => rank(a) - rank(b) || a.k - b.k || a.w - b.w)) for (let w = Math.max(s.w, -26); w < end(s) && w <= 39; w++) { const c = s.row * WEEKS + at(w); cells.has(c) ? cells.get(c).push(s) : cells.set(c, [s]) }
    for (let row = 0; row < ROWS; row++) {
      const p = personOf(row), base = p ? D.person(p).base : 1e6
      for (let i = 0; i < WEEKS; i++) {
        const c = row * WEEKS + i, w = i - 26, list2 = cells.get(c) ?? [], away = p ? D.awayOf(p, w) : 0, total = list2.reduce((z, s) => z + s.pct, 0) + away, v = p ? total / base : 0, f = puff(v)
        this.V[c] = v; this.away[c] = away
        let y = (-total / 2) * f
        for (const s of list2) { s.goal[w - s.w] = y + (s.pct * f) / 2; s.puff[w - s.w] = f; y += s.pct * f }
        this.awayOff[c] = y + (away * f) / 2
        this.Ht[c] = v > FULL ? total * f - base : 0
      }
    }
  }
  /** Kabarmanın komşulara verdiği itme */
  tension() {
    const { order, Ut, Ht } = this, soft = new Float32Array(WEEKS)
    Ut.fill(0)
    order.forEach((r, a) => {
      let any = false
      for (let i = 0; i < WEEKS; i++) { const h = (j) => (j < 0 || j >= WEEKS ? 0 : Ht[r * WEEKS + j]); soft[i] = h(i) * 0.5 + (h(i - 1) + h(i + 1)) * 0.21 + (h(i - 2) + h(i + 2)) * 0.05 + Math.max(h(i - 1), h(i + 1), h(i)) * 0.12; if (soft[i] > 0.01) any = true }
      if (!any) return
      order.forEach((q, b) => {
        if (b === a) return
        const f = Math.sign(b - a) * GAIN * Math.exp(-(Math.abs(b - a) - 1) / REACH)
        if (Math.abs(f) < 0.02) return
        for (let i = 0; i < WEEKS; i++) Ut[q * WEEKS + i] += soft[i] * f
      })
    })
  }
  /** Bir yere dokun: telleri titret */
  pluck(row, w, force) { for (let i = Math.max(0, at(w) - 4); i < Math.min(WEEKS, at(w) + 5); i++) this.Uv[row * WEEKS + i] += force * Math.exp(-(((i - at(w)) / 1.7) ** 2)); this.wake() }

  /** Zar gibi: yay + sönüm + komşuya gerilim. → hâlâ hareket var mı */
  step(ms) {
    if (!this.energy) return false
    const { U, Uv, Ut, H, Ht, order } = this
    let left = Math.min(48, ms) / 1000, top = 0
    while (left > 0) {
      const dt = Math.min(0.008, left); left -= dt
      for (let a = 0; a < order.length; a++) {
        const r = order[a] * WEEKS, up = a ? order[a - 1] * WEEKS : -1, dn = a < order.length - 1 ? order[a + 1] * WEEKS : -1
        for (let i = 0; i < WEEKS; i++) {
          const c = r + i, d = U[c] - Ut[c]
          let pull = 0
          if (i) pull += U[c - 1] - Ut[c - 1] - d
          if (i < WEEKS - 1) pull += U[c + 1] - Ut[c + 1] - d
          if (up >= 0) pull += (U[up + i] - Ut[up + i] - d) * 0.6
          if (dn >= 0) pull += (U[dn + i] - Ut[dn + i] - d) * 0.6
          Uv[c] += (-130 * d - 7.6 * Uv[c] + 210 * pull) * dt
        }
      }
      for (const r of order) for (let c = r * WEEKS, e = c + WEEKS; c < e; c++) { U[c] += Uv[c] * dt; H[c] += (Ht[c] - H[c]) * Math.min(1, dt * 7); const m = Math.abs(Uv[c]) + Math.abs(U[c] - Ut[c]) * 8 + Math.abs(H[c] - Ht[c]); if (m > top) top = m }
      for (const s of this.strands) {
        s.hv += (170 * (s.pct - s.h) - 24 * s.hv) * dt; s.h += s.hv * dt; s.grow = Math.min(1, s.grow + dt * 2.4)
        if (s.grow < 1 || Math.abs(s.hv) > 1) top = Math.max(top, 9)
        for (let j = 0; j < s.n; j++) { s.vel[j] += (150 * (s.goal[j] - s.off[j]) - 19 * s.vel[j]) * dt; s.off[j] += s.vel[j] * dt; const m = Math.abs(s.vel[j]); if (m > top) top = m }
      }
    }
    for (const s of this.strands) if (s.fly) {
      s.fly.t += ms / s.fly.dur
      if (s.fly.t >= 1) { s.fly = null; this.pluck(s.row, s.w + (s.n >> 1), 70) }
      top = Math.max(top, 9)
    }
    if (top < 0.6) { U.set(Ut); H.set(Ht); Uv.fill(0); for (const s of this.strands) { s.off.set(s.goal); s.vel.fill(0); s.h = s.pct; s.hv = 0 } this.energy = 0; return false }
    return true
  }
}
