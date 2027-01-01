// Sahne: saat + veri + hareket + kamera + ressam. React'in dışında yaşar, kıpırdamayınca durur.
import { clamp, isCalm } from "@tyro/ui"
import { shapeOf } from "@/state/index.js"
import { Camera } from "./camera.js"
import { Field } from "./field.js"
import { Flat } from "./flat.js"
import { lamps, monthAt, pits, shapeAt, sparks } from "./model.js"
import { at, HQ, latOf, lonOf, X, Y } from "./pins.js"
import { Painter } from "./painter.js"

const LEAD = 26 // ışık yolu bayiye açılıştan bu kadar gün önce uzanmaya başlar
const smooth = (v) => { const x = clamp(v, 0, 1); return x * x * (3 - 2 * x) }
export class Scene {
  /** inset: kart boyu; çubuklar ve kıvılcımlar küçük levhada da okunacak kalınlıkta */
  constructor(canvas, phone, clock, inset = false) {
    // Işık ekranın sol üstünden: telefonda levha döndüğü için güneş de döner
    const a = phone ? 2.5 - 1.08 : 2.5, to = [Math.cos(a), Math.sin(a)], e = 0.66
    this.sun = [to[0] * Math.cos(e), to[1] * Math.cos(e), Math.sin(e)]
    this.clock = clock; this.cam = new Camera(phone); this.field = new Field({ to, slope: Math.tan(e), phone: !!phone }); this.phone = phone; this.bulk = inset ? { rad: 1.75, tall: 1.3, spark: 0.55, top: 1.22, hq: 10, edge: 4 } : { rad: 1, tall: 1, spark: 1, top: 1, hq: 17 }
    this.see = { metric: "abonelik" }; this.tags = new Map(); this.hover = null; this.canvas = canvas
    this.paint = Painter.open(canvas) ?? new Flat(canvas); this.paint.setPins(this.field.b)
    this.off = clock.subscribe(() => this.wake()); this.first = true
    canvas.addEventListener("webglcontextlost", (this.lost = (ev) => { ev.preventDefault(); this.dead = true }))
    canvas.addEventListener("webglcontextrestored", (this.back = () => { this.dead = false; this.paint.build(); this.paint.setPins(this.field.b); this.paint.setSparks(this.sp); this.wake() }))
  }
  /** Seçiciler değişince (eylem, bayi gözü) */
  data() {
    const list = lamps(), known = new Set(this.field.L.map((l) => l.id)), had = known.size > 0
    if (this.list !== list) { this.list = list; this.field.setLamps(list); if (had) for (const l of this.field.L) if (!known.has(l.id) && !l.opened) l.birth = -0.9 }
    this.pits = pits(); const s = sparks()
    if (this.sp !== s) { this.sp = s; this.paint.setSparks(s); this.spPin = Int32Array.from({ length: s.n }, (_, i) => at(this.field.b, s.x[i], s.y[i])) }
    this.wake()
  }
  /** see: { metric, region, plate, dealer, as, regionOf, only } · only: { ids, plates } süzgeçte kalan bayiler */
  look(see) { this.see = see; this.wake() }
  resize(w, h, pad, clear) { if (!w || !h) return; this.cam.resize(w, h, pad, clear, [HQ.x, HQ.y, 2]); this.size = [w, h]; this.full = Math.min(2, devicePixelRatio || 1); this.sharp(this.full); this.ready = true; this.wake() }
  /** Yavaş makinede hareket sürerken çözünürlük düşer, durunca tam çözünürlükte bir kez daha çizilir */
  sharp(dpr) { if (this.dpr === dpr && this.drawn === this.size) return; this.dpr = dpr; this.drawn = this.size; this.paint.resize(...this.size, dpr) }
  theme(colors, dark) { this.paint.theme(colors, dark); this.wake() }
  wake() { if (this.raf || this.dead || this.gone) return; if (this.inside) { this.again = true; return } // kare sürerken gelen haber ikinci bir döngü açmasın
    this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.frame(t)) }
  frame(t) {
    this.raf = 0
    if (this.gone || this.dead || !this.ready || !this.list) return
    this.inside = true; this.again = false
    const calm = isCalm(), dt = Math.min(0.3, Math.max(0.001, (t - this.last) / 1000)); this.last = t
    this.slow = (this.slow ?? 0.016) * 0.8 + dt * 0.2
    this.clock.tick(dt)
    // Uzun kare küçük adımlara bölünür: yay patlamaz, hareket duvar saatine uyar
    const n = Math.max(1, Math.ceil(dt / 0.018)); let busy = this.clock.busy
    for (let k = 0; k < n; k++) busy = (this.field.step(dt / n, this.want(calm, dt / n)) && k === n - 1) || busy
    busy = this.cam.step(dt, calm) || busy || this.first
    this.first = false
    const behind = this.paint.behind?.(); this.lag = (this.lag ?? 0) * 0.93 + (behind ? 0.07 : 0)
    this.lite = busy && (this.slow > 0.05 || this.lag > 0.4)
    if (behind) busy = true
    else { this.sharp(this.lite ? Math.min(1, this.full) : this.full); this.draw() }
    this.inside = false
    if (busy || this.again) this.raf = requestAnimationFrame((k) => this.frame(k)); else this.slow = 0.016
  }
  want(calm, dt) {
    const { see, field } = this, T = this.clock.t, m = monthAt(T), a = Math.floor(m), b = Math.min(24, a + 1), f = m - a, shape = shapeAt(see.metric), A = shape[a], B = shape[b], n = field.L.length
    const w = (this.w ??= { h: [], g: [], r: [], on: [], pit: new Float32Array(100) })
    for (let k = 0; k < n; k++) {
      const l = field.L[k]
      if (l.birth < 0) l.birth += dt
      w.on[k] = T >= l.opened && !(l.birth < 0); w.h[k] = A.h[k] + (B.h[k] - A.h[k]) * f; w.g[k] = A.h[k] ? A.g[k] + (B.g[k] - A.g[k]) * f : B.g[k]; w.r[k] = A.r[k] + (B.r[k] - A.r[k]) * f
    }
    for (const p of this.pits) { const waits = p.opened === 0 && field.L.some((l) => l.plate === p.plate && l.birth < 0); w.pit[p.plate] = p.opened == null || T < p.opened || waits ? p.depth : 0 }
    if (field.L.some((l) => l.birth < 0)) field.still = false
    w.calm = calm; w.born = this.clock.playing || field.L.some((l) => l.birth != null) ? this.onBirth : null; w.soft = this.clock.busy && !this.clock.playing; w.hover = this.hover?.plate ?? null
    w.dimOf = (p) => (see.as ? (p === see.as ? 0 : 1) : see.region && see.regionOf.get(p) !== see.region ? 0.92 : see.plate && p !== see.plate ? 0.5 : !see.region && see.only && !see.only.plates.has(p) ? 0.9 : 0)
    w.lampDim = (k) => (see.dealer && field.L[k].id !== see.dealer ? 0.45 : see.only && !see.only.ids.has(field.L[k].id) ? 0.9 : 0)
    return w
  }
  draw() {
    const { field, cam, see, bulk } = this, z = cam.at.zoom, near = smooth((z - 1.25) / 1.6), hs = z ** -0.5, T = this.clock.t, h = field.h
    const hot = this.hover?.id ?? see.dealer, money = see.metric === "ciro", loss = (this.loss = (this.loss ?? 0) + ((see.metric === "kayip" ? 1 : 0) - (this.loss ?? 0)) * 0.14)
    if (Math.abs(loss - (see.metric === "kayip" ? 1 : 0)) > 0.01) field.still = false
    this.top = 1.98 * hs * bulk.top
    const paths = []
    for (const l of field.L) {
      l.cx = l.x + (l.tx - l.x) * near; l.cy = l.y + (l.ty - l.y) * near; l.off = field.dim[l.plate] * 0.92
      l.tall = Math.max(0, 0.07 * Math.min(1, l.h * 12) + 1.2 * l.h) * hs * (1 - l.off * 0.5) * bulk.tall; l.rad = 0.047 * bulk.rad * z ** -0.55 * (0.85 + 0.35 * clamp(l.h, 0, 1)); l.hot = l.id === hot ? 1 : 0
      const wait = l.birth < 0 ? 1 + l.birth / 0.9 : !l.on && T < l.opened ? 1 - (l.opened - T) / LEAD : null, mine = l.id === hot
      const base = l.on ? (money ? 0.10 + 0.55 * l.h : 0.13) * (1 - l.off) * (1 - l.dim) * (1 - loss * 0.7) : 0
      const pulse = wait != null && wait > 0 && (this.clock.playing || l.birth < 0) ? [wait * 1.02, 1] : l.flash > 0.02 ? [1, l.flash * 0.8] : [0, 0]
      if (base > 0.01 || mine || pulse[1]) paths.push([HQ.x, HQ.y, this.top, l.cx, l.cy, l.base + l.tall + 0.02, mine ? 2 : money ? 0.4 + 3.4 * l.h : 0.3, mine ? 0.95 : base, ...pulse])
    }
    const d = this.paint.sparkData, s = this.sp
    if (d) for (let i = 0; i < s.n; i++) { const q = this.spPin[i]; d[i * 2] = (q >= 0 ? h[q] : 0) + (0.03 + ((i * 0.618) % 1) * 0.13) * hs; // kıvılcımlar iğnelerin üstünde asılı durur
      d[i * 2 + 1] = Math.min(1, field.dim[field.L[s.lamp[i]].plate] + field.L[s.lamp[i]].dim * 0.6) }
    this.paint.draw({ cam, sun: this.sun, field, day: T, loss, paths, halo: (this.phone ? 34 : 46) * z ** 0.45, spark: (this.phone ? 1.7 : 2.1) * bulk.spark * z ** 0.72, sp: s, top: this.top, lite: this.lite })
    this.place()
    this.onDraw?.()
  }
  // ── Yazı ve küre: tuvalin üstündeki öğeler levhadaki yerlerine tutunur ──
  tag(key, el, where) { if (el) this.tags.set(key, { el, where, size: null }); else this.tags.delete(key); this.wake() }
  /** Adlar çakışmaz: önce üste, sığmazsa sağa ya da sola; hiç yer yoksa gizlenir (sıra önem sırasıdır) */
  place() {
    const taken = []
    for (const t of this.tags.values()) {
      const { el, where } = t, w = where(this)
      if (!w) { el.style.visibility = "hidden"; continue }
      const p = this.cam.project(w[0], w[1], w[2]), word = /^(ad|aday)$/.test(el.dataset.kind) && el.firstElementChild
      el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`
      if (word) {
        const [W, H] = (t.size ??= [word.offsetWidth + 6, word.offsetHeight]), at = { top: [p.x - W / 2, p.y - H - 9], right: [p.x + 11, p.y - 4], left: [p.x - W - 11, p.y - 4] }
        const edge = this.bulk.edge, side = Object.keys(at).find((k) => (!edge || (at[k][0] > edge && at[k][0] + W < this.size[0] - edge && at[k][1] > 0)) && !taken.some((b) => at[k][0] < b[0] + b[2] && at[k][0] + W > b[0] && at[k][1] < b[1] + b[3] && at[k][1] + H > b[1]))
        word.style.visibility = side ? "" : "hidden"; el.style.visibility = ""; if (side) { el.dataset.side = side; taken.push([...at[side], W, H]) }
      } else { el.style.visibility = ""; if (el.className === "ag-hq") taken.push([p.x - this.bulk.hq, p.y - this.bulk.hq, this.bulk.hq * 2, this.bulk.hq * 2]) } // kürenin üstüne ad yazılmaz
    }
  }
  /** Levhanın o noktadaki yüksekliği */
  high(x, y) { const i = at(this.field.b, x, y); return i < 0 ? 0 : this.field.h[i] }
  lamp(id) { return this.field.L.find((l) => l.id === id) }
  /** Bayinin tepesi (etiket için) */
  tip(id) { const l = this.lamp(id); return l && l.on ? [l.cx ?? l.x, l.cy ?? l.y, l.base + (l.tall ?? 0)] : null }
  hq() { return [HQ.x, HQ.y, this.top ?? 2] }
  // ── İmleç ──
  pick(px, py, slop = 9) {
    let best = null, near = slop
    for (const l of this.field.L) {
      if (!l.on || l.off > 0.5 || l.dim > 0.6) continue
      const a = this.cam.project(l.cx, l.cy, l.base), b = this.cam.project(l.cx, l.cy, l.base + l.tall), ux = b.x - a.x, uy = b.y - a.y, t = clamp(((px - a.x) * ux + (py - a.y) * uy) / (ux * ux + uy * uy || 1), 0, 1), d = Math.hypot(px - a.x - ux * t, py - a.y - uy * t)
      if (d < near) { near = d; best = l }
    }
    const g = this.cam.ground(px, py, 0.03); let pin = g ? at(this.field.b, g[0], g[1]) : -1
    return { id: best?.id ?? null, plate: best?.plate ?? (pin >= 0 ? this.field.b.plate[pin] : null), g, lon: g && lonOf(g[0]), lat: g && latOf(g[1]) }
  }
  point(p, down) {
    const was = this.hover; this.hover = p
    const r = 0.26 * this.cam.at.zoom ** -0.5
    this.field.press(p?.g && p.plate ? { x: p.g[0], y: p.g[1], r, deep: down ? 0.17 : 0.07 } : null)
    if (was?.id !== p?.id || was?.plate !== p?.plate || p?.g) this.wake()
  }
  // ── Işık hedefleri (ekran koordinatı) ──
  rect(kind, id) {
    const o = this.canvas.getBoundingClientRect(), box = (pts, pad) => { const q = pts.map((v) => this.cam.project(...v)), l = Math.min(...q.map((p) => p.x)) - pad, t = Math.min(...q.map((p) => p.y)) - pad; return { left: o.left + Math.max(4, l), top: o.top + Math.max(4, t), width: Math.min(o.width - 8, Math.max(...q.map((p) => p.x)) + pad) - Math.max(4, l), height: Math.max(...q.map((p) => p.y)) + pad - Math.max(4, t) } }
    if (kind === "bayi") { const l = this.lamp(id); return l && l.on ? box([[l.cx, l.cy, l.base], [l.cx, l.cy, l.base + l.tall]], 15) : null }
    const s = kind === "il" ? shapeOf.get(+id) : null
    return box((s ? s.polys.flatMap(([ring]) => ring) : [[26, 40.2], [26.2, 38.4], [30.4, 36.3], [36.1, 35.9], [44.7, 37.2], [44.6, 39.7], [41.6, 41.5], [35, 42], [27, 41.9]]).map(([lon, lat]) => [X(lon), Y(lat), 0]), s ? 6 : 14)
  }
  close() { this.gone = true; cancelAnimationFrame(this.raf); this.off(); this.canvas.removeEventListener("webglcontextlost", this.lost); this.canvas.removeEventListener("webglcontextrestored", this.back); this.paint.close?.() }
}
