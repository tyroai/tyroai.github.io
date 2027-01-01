// Tezgâhın motoru: kamera, ölçü, döngü ve isabet. React'e karede bir kez haber verir, çizimi paint.js yapar.
import { FIRST, LAST, MONTHS, NOW, PORTFOLIO, WEEKS, at, ink, inRange, when } from "../state/index.js"
import { clamp, isCalm, month } from "@tyro/ui"
import { Body } from "./body.js"
import { place } from "./layout.js"
import { paint } from "./paint.js"
import { palette } from "./tones.js"

const smooth = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x) }
/** Görünümün hafta sayısı: [hafta, ay, çeyrek] */
const SPAN = { wide: { hafta: 13, ay: 37, ceyrek: WEEKS + 1.2 }, slim: { hafta: 7, ay: 15, ceyrek: 34 } }

export class Loom {
  constructor(canvas, on) {
    this.c = canvas; this.g = canvas.getContext("2d"); this.on = on
    this.body = new Body(); this.cam = { t0: 0, span: 37, gt: 0, gs: 37 }
    this.Y = new Map(); this.A = new Map(); this.Yg = new Map() // satır merkezi, görünürlük
    this.k = 0; this.kg = 0; this.unit = 20; this.sy = 0; this.syMax = 0; this.reveal = 0
    this.mark = { pr: null, row: null, hover: null, held: null, preview: null, cursor: null, finish: null, orb: null, trail: [] }
    this.dim = new Map(PORTFOLIO.map((p) => [p.id, 1])); this.w = 0; this.h = 0; this.hops = []; this.clock = 0
    this.tick = this.tick.bind(this)
  }
  // ── Ölçü
  resize(w, h, box) {
    const first = !this.w, dpr = Math.min(2, devicePixelRatio || 1)
    this.w = w; this.h = h; this.box = box; this.dpr = dpr
    this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr)
    if (this.view) this.look(this.view, first)
    this.draw()
  }
  tone(theme) { this.theme = theme; this.pal = palette(this.c, theme); this.yarns = new Map(PORTFOLIO.map((p) => [p.id, ink(p.id, theme)])); this.draw() }
  get px() { return (this.w - this.box.left) / this.cam.span }
  x(w) { return this.box.left + (w - this.cam.t0) * this.px }
  weekf(x) { return this.cam.t0 + (x - this.box.left) / this.px }
  weekAt(x) { return Math.floor(this.cam.t0 + (x - this.box.left) / this.px) }
  /** Kumaş atkıyla toplanır: geçmiş, açık ipliklerden biraz dardır */
  gather(w) { return -0.055 * (1 - smooth((w - NOW + 0.3) / 2.6)) }
  /** Satırın o haftadaki merkezi (i: hafta dizisi) */
  yc(row, i, U = this.body.U) { const y = this.Y.get(row) ?? 0, j = clamp(i, 0, WEEKS - 1); return y - this.sy + (y - this.mid) * this.gather(i + FIRST + 0.5) + U[row * WEEKS + j] * this.k }
  /** Açılışta ışığın ulaştığı yer */
  get front() { const nx = this.x(NOW); return nx + (this.w - nx + 190) * (1 - (1 - this.reveal) ** 3) }
  pitch(row) { return (this.sizes.get(row) ?? 1) * this.unit }

  // ── Görünüm
  look(view, snap = false) {
    const { zoom, plan, slim } = view, was = this.view
    this.view = view
    if (!this.w) return
    const p = place(plan.rows, { top: this.box.top, bottom: this.h - this.box.bottom, min: slim ? 18.5 : 19, max: plan.rows.length < 14 ? (slim ? 64 : 104) : slim ? 44 : 62 })
    this.plan = plan; this.sizes = new Map(plan.rows.map((r) => [r.row, r.size])); this.unit = p.unit; this.mid = (p.top + Math.min(p.bottom, p.top + p.height)) / 2
    this.kg = (p.unit * (plan.rows.length < 14 ? 0.56 : 0.64)) / 100; this.syMax = Math.max(0, p.height - (p.bottom - p.top)); this.sy = clamp(this.sy, 0, this.syMax)
    const jump = snap || isCalm() || !this.Y.size
    for (const [r, y] of p.y) { this.Yg.set(r, y); if (jump || !this.Y.has(r) || !((this.A.get(r) ?? 0) > 0.05)) this.Y.set(r, y); if (jump) this.A.set(r, 1); else if (!this.A.has(r)) this.A.set(r, 0) }
    for (const r of this.Y.keys()) if (!p.y.has(r)) { this.Yg.delete(r); if (jump) { this.Y.delete(r); this.A.delete(r) } }
    this.body.order = plan.rows.map((r) => r.row); this.rank = new Map(this.body.order.map((r, i) => [r, i]))
    if (this.body.D) { this.body.tension(); this.thread() }
    const span = (slim ? SPAN.slim : SPAN.wide)[zoom], keep = !was || was.zoom !== zoom || snap
    if (keep) { const f = zoom === "ceyrek" && !slim ? null : slim ? 0.2 : 0.26; this.cam.gs = span; this.pan(f == null ? FIRST - 0.4 : NOW - span * f, jump && !was) }
    if (jump) { this.k = this.kg; this.cam.span = this.cam.gs; this.cam.t0 = this.cam.gt; this.body.U.set(this.body.Ut) }
    this.body.wake(); this.run()
  }
  pan(t0, snap) { this.cam.gt = clamp(t0, FIRST - 0.4, Math.max(FIRST - 0.4, LAST + 1.4 - this.cam.gs)); if (snap || isCalm()) this.cam.t0 = this.cam.gt; this.run() }
  scroll(y) { this.sy = clamp(y, 0, this.syMax); this.draw() }
  /** Haftayı ve satırı görünür kıl */
  reveals(row, w0, w1) {
    const { gt, gs } = this.cam
    if (w0 < gt + gs * 0.06 || w1 > gt + gs * 0.94) this.pan((w0 + w1) / 2 - gs / 2)
    const y = this.Yg.get(row)
    if (y != null && this.syMax) { if (y - this.sy < this.box.top + 30) this.scroll(y - this.box.top - 60); else if (y - this.sy > this.h - this.box.bottom - 30) this.scroll(y - this.h + this.box.bottom + 60) }
  }

  // ── Plan
  weave(D, opt) {
    const calm = isCalm()
    this.body.weave(D, { order: this.plan?.rows.map((r) => r.row), ...opt, snap: opt?.snap || calm })
    const ends = new Map()
    for (const s of this.body.strands) ends.set(`${s.row}|${s.pr}|${s.w}`, s)
    for (const s of this.body.strands) { s.next = ends.get(`${s.row}|${s.pr}|${s.w + s.n}`) ?? null; if (s.next) s.next.prev = s }
    this.thread()
    this.run()
  }
  /** Satır değiştiren iplikler: her parça, projenin o hafta süren en yakın satırından gelir */
  thread() {
    let q = 0
    const rank = (s) => this.rank?.get(s.row) ?? 99, by = new Map()
    for (const s of this.body.strands) by.has(s.pr) ? by.get(s.pr).push(s) : by.set(s.pr, [s])
    this.hops = [...by.values()].flatMap((list) => list.map((b) => {
      if (b.prev) return null
      const near = list.filter((a) => a !== b && a.row !== b.row && (a.w < b.w || (a.w === b.w && (a.pct > b.pct || (a.pct === b.pct && a.id < b.id)))) && a.w + a.n >= b.w).sort((x, y) => Math.abs(rank(x) - rank(b)) - Math.abs(rank(y) - rank(b)))[0]
      return near ? { pr: b.pr, a: near, b, w: b.w, pct: Math.min(near.pct, b.pct), q: q++ } : null
    }).filter(Boolean))
  }
  set(mark) { Object.assign(this.mark, mark); this.run() }

  // ── Döngü: iş bitince durur
  run() { if (!this.id && this.w && this.view) { this.last = performance.now(); this.id = requestAnimationFrame(this.tick) } }
  draw() { if (!this.id && this.w && this.view && this.pal) { paint(this); this.on.frame?.(this) } }
  stop() { cancelAnimationFrame(this.id); this.id = 0; this.dead = true }
  tick(t) {
    if (this.dead) return
    const ms = Math.min(48, t - this.last), f = (r) => 1 - Math.exp((-ms / 1000) * r)
    this.last = t; this.clock += ms
    let busy = this.body.step(ms)
    const go = (a, b, r, e) => { const n = a + (b - a) * f(r); if (Math.abs(b - n) > e) { busy = true; return n } return b }
    const c = this.cam
    c.t0 = go(c.t0, c.gt, 9, 0.004); c.span = go(c.span, c.gs, 9, 0.004); this.k = go(this.k, this.kg, 9, 0.0004)
    for (const r of [...this.Y.keys()]) {
      const on = this.Yg.has(r)
      if (on) this.Y.set(r, go(this.Y.get(r), this.Yg.get(r), 8, 0.1))
      const a = go(this.A.get(r) ?? 0, !on ? 0 : this.mark.row == null || this.mark.row === r ? 1 : 0.22, on ? 8 : 12, 0.01)
      this.A.set(r, a); if (!on && !a) { this.Y.delete(r); this.A.delete(r) }
    }
    if (isCalm()) this.reveal = 1; else if (this.reveal < 1) { this.reveal = Math.min(1, this.reveal + ms / 1350); busy = true }
    const m = this.mark, solo = m.pr, faint = m.preview ? 0.3 : m.held ? 0.5 : 1
    for (const [pr, v] of this.dim) this.dim.set(pr, go(v, solo ? (pr === solo ? 1 : 0.13) : m.hover && m.hover.pr !== pr ? 0.62 * faint : faint, 11, 0.01))
    if (this.on.step?.(this, ms)) busy = true
    paint(this); this.on.frame?.(this)
    this.id = busy ? requestAnimationFrame(this.tick) : 0
  }

  /** Eksen işaretleri: yakında hafta, uzakta ay */
  ticks(a, b) {
    const px = this.px
    if (px > 52) { const out = []; for (let w = Math.max(FIRST, Math.floor(a)); w <= Math.min(LAST, b); w++) out.push({ w, label: when(w * 7), bold: false }); return out }
    const every = px * 4.35 > 34 ? 1 : px * 4.35 > 17 ? 2 : 3
    return MONTHS.filter((m) => m.w >= a && m.w <= b && !(m.date.getMonth() % every)).map((m) => ({ w: m.w, label: m.date.getMonth() ? month(m.date) : String(m.date.getFullYear()), bold: !m.date.getMonth() }))
  }

  // ── İsabet: ekrandaki nokta hangi satır, hafta ve iplik
  pick(x, y, near = 3.5) {
    if (x < this.box.left || y < this.box.top - 14 || y > this.h - this.box.bottom + 20) return null
    const w = this.weekAt(x), i = at(w)
    if (!inRange(w)) return null
    let row = null, best = 1e9
    for (const r of this.body.order) { const d = Math.abs(this.yc(r, i) - y) / this.pitch(r); if (d < best) { best = d; row = r } }
    if (row == null || best > 0.9) return null
    let seg = null
    for (const s of this.body.strands) if (s.row === row && w >= s.w && w < s.w + s.n && !s.held) { const j = w - s.w, d = Math.abs(this.yc(row, i) + s.off[j] * this.k - y) - (s.pct * this.k * s.puff[j]) / 2; if (d < near) { near = d; seg = s } }
    return { row, w, seg }
  }
  /** U: satırların durduğu yer; sürüklerken tutuş anındaki (yoksa kabaran satır komşusunu iter, hedef kaçar) */
  rowAt(y, w, U) { let row = null, best = 1e9; for (const r of this.body.order) { const d = Math.abs(this.yc(r, clamp(at(w), 0, WEEKS - 1), U) - y); if (d < best) { best = d; row = r } } return row }
  /** Tuval içinde bir satır parçasının dikdörtgeni */
  rect(row, w0, w1) {
    const a = clamp(this.x(w0), this.box.left, this.w), b = clamp(this.x(w1 + 1), this.box.left, this.w), i = clamp(at(Math.round((w0 + w1) / 2)), 0, WEEKS - 1), tall = Math.max(this.pitch(row), this.body.V[row * WEEKS + i] * 100 * this.k * 1.3)
    return this.Yg.has(row) && b > a ? { left: a, top: this.yc(row, i) - tall / 2, width: b - a, height: tall } : null
  }
  /** İpliğin ekranda görünen kısmı */
  rectOf(pr) {
    const rs = this.body.strands.filter((s) => s.pr === pr && s.w + s.n > this.cam.t0 && s.w < this.cam.t0 + this.cam.span).map((s) => this.rect(s.row, s.w, s.w + s.n - 1)).filter(Boolean)
    if (!rs.length) return null
    const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top))
    return { left: l, top: t, width: Math.max(...rs.map((r) => r.left + r.width)) - l, height: Math.max(...rs.map((r) => r.top + r.height)) - t }
  }
}
