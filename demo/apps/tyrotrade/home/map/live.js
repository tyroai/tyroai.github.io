// Haritanın hareketi: kamera, taşıtların yeri ve üstlerindeki etiketler her karede burada yürür. Sayfa (React) kareye karışmaz;
// yalnız hareket bitince yeni bakışa göre adları bir kez yerleştirir (onRest). Böylece yavaş bilgisayarda da akar.
import { look, WORLD } from "./look.js"

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches, glide = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const LIFT = 30, CLOSEST = 42 // uçağın seyir yüksekliği (px) · en yakın bakışta 1 derece (px)

export class Live {
  constructor({ onRest }) { this.onRest = onRest; this.at = new Map(); this.els = new Map(); this.list = []; this.w = this.h = 0; this.cam = this.goal = null; this.turnOff = false }
  /** home: ilk görünümün kamerası; en uzak bakış odur */
  size(w, h, home, solid) { this.w = w; this.h = h; this.home = home; this.solid = solid; this.seen = null }
  get view() { const c = this.cam; if (!this.seen || this.from !== c) { this.seen = look(this.solid, c, this.w, this.h); this.from = c } return this.seen }
  /** 0: dünya, 1: yakın. Taşıtın boyu, dağın yüksekliği buna göre yürür */
  level(k = this.cam.k) { return clamp(Math.log(k / this.home.k) / Math.log(2.4), 0, 1) }

  // ── Kamera ──
  /** Hareketsiz oturur */
  snap(c) { this.fly = null; this.cam = this.goal = c; this.draw(); this.settle() }
  /** Düğmeyle gidiş: yumuşak kalkar, yumuşak durur */
  to(c, ms = 620) { if (calm() || !this.cam) return this.snap(c); this.fly = { a: this.cam, b: c, t: 0, ms }; this.goal = c; this.veil(c.k); this.kick(); return undefined }
  /** Tekerlek ve savurma: kamera hedefin peşinden gider */
  chase(c) { this.fly = null; this.goal = this.fence(c); if (calm()) this.cam = this.goal; this.kick() }
  /** Parmak altında: yer parmağa yapışık */
  hold(c) { this.fly = null; this.cam = this.goal = this.fence(c); this.kick() }
  /** Harita elden kaçmasın: en uzak ilk görünüm, kenarda dünya biter */
  fence({ x, y, k, oy }) {
    const H = this.home, q = clamp(k, H.k, Math.max(CLOSEST, H.k * 2)), hw = this.w / q / 2, hh = this.h / q / 2 / 0.8, mid = (v, c, a, b) => clamp(v, Math.min(c, a), Math.max(c, b))
    return { x: mid(x, H.x, WORLD[0] - 6 + hw, WORLD[2] + 6 - hw), y: mid(y, H.y, WORLD[1] - 4 + hh, WORLD[3] + 4 - hh), k: q, oy }
  }
  /** Ekrandaki (sx, sy) yerinde durarak yakınlaşır */
  zoom(f, sx = this.w / 2, sy = this.h / 2 + this.goal.oy) {
    const g = this.goal, [px, py] = look(this.solid, g, this.w, this.h).ground(sx, sy), k = clamp(g.k * f, this.home.k, Math.max(CLOSEST, this.home.k * 2)), [ax, ay] = look(this.solid, { x: 0, y: 0, k, oy: g.oy }, this.w, this.h).ground(sx, sy)
    return { x: px - ax, y: py - ay, k, oy: g.oy }
  }
  /** Yerin (px, py) noktası ekranda (sx, sy)'ye gelsin */
  pin([px, py], sx, sy, k = this.cam.k) { const [ax, ay] = look(this.solid, { x: 0, y: 0, k, oy: this.cam.oy }, this.w, this.h).ground(sx, sy); return { x: px - ax, y: py - ay, k, oy: this.cam.oy } }

  // ── Kare ──
  kick() { if (!this.raf && !this.gone) { this.last = 0; this.raf = requestAnimationFrame((n) => this.step(n)) } }
  step(n) {
    this.raf = 0; if (this.gone || !this.cam) return
    const gap = this.last ? n - this.last : 16, dt = Math.min(48, gap); this.last = n; let more = false; const was = this.cam
    if (this.fly) {
      const f = this.fly, t = Math.min(1, (f.t += dt) / f.ms), e = glide(t), k = Math.exp(Math.log(f.a.k) + (Math.log(f.b.k) - Math.log(f.a.k)) * e), far = 1 / f.b.k - 1 / f.a.k, p = Math.abs(Math.log(f.b.k / f.a.k)) > 0.02 ? (1 / k - 1 / f.a.k) / far : e
      this.cam = t === 1 ? f.b : { x: f.a.x + (f.b.x - f.a.x) * p, y: f.a.y + (f.b.y - f.a.y) * p, k, oy: f.a.oy + (f.b.oy - f.a.oy) * e }; if (t === 1) this.fly = null; else more = true
    } else if (this.cam !== this.goal) {
      const a = this.cam, g = this.goal, u = 1 - Math.exp(-dt / 85), k = a.k * (g.k / a.k) ** u, p = Math.abs(Math.log(g.k / a.k)) > 0.004 ? (1 / k - 1 / a.k) / (1 / g.k - 1 / a.k) : u, done = Math.abs(Math.log(g.k / a.k)) < 0.0015 && Math.hypot(g.x - a.x, g.y - a.y) * g.k < 0.4
      this.cam = done ? g : { x: a.x + (g.x - a.x) * p, y: a.y + (g.y - a.y) * p, k, oy: a.oy + (g.oy - a.oy) * u }; more = !done
    }
    this.going = was !== this.cam; this.veil(this.cam.k); more = this.ease(dt) || more
    this.draw()
    if (more) { this.pace(gap); this.raf = requestAnimationFrame((m) => this.step(m)) } else { this.last = 0; this.going = false; this.settle(); this.dress() }
  }
  /** Bilgisayar yetişemiyorsa çizimin inceliği bir basamak iner, hareket akıcı kalır */
  pace(ms) { if (ms > 200) return; this.slow = (this.slow ?? 12) * 0.92 + Math.min(50, ms) * 0.08; this.n = (this.n ?? 0) + 1; if (this.n > 24 && this.slow > 23) { this.n = 0; this.slow = 12; this.stage?.lighten() } }
  settle() { const c = this.cam; if (this.mute || this.rested === c) return; this.rested = c; this.veiled = false; this.onRest(c) }

  // ── Taşıtlar: [{ id, x, y, sx, sy: kıyıdan pay (px), ox, oy: kalabalıkta itilme (px), turn, arc, land, px: [dünya, yakın], on }] ──
  put(list) {
    const live = new Set(list.map((m) => m.id)); this.list = list; let more = false
    for (const m of list) { const a = this.at.get(m.id); if (!a || calm()) this.at.set(m.id, { ...m, s: m.on ? 1.18 : 1 }); else more = true }
    for (const id of this.at.keys()) if (!live.has(id)) this.at.delete(id)
    if (more) this.ease(0)
  }
  /** Yeni yerine kayar. Hâlâ yolda olan varsa true */
  ease(dt) {
    const u = 1 - Math.exp(-dt / 70); let more = false
    for (const m of this.list) {
      const a = this.at.get(m.id); let d = ((m.turn - a.turn + 540) % 360) - 180; a.land = m.land; a.px = m.px
      for (const k of ["x", "y", "sx", "sy", "ox", "oy", "arc"]) { const g = m[k] - a[k]; if (Math.abs(g) > 0.002) { a[k] += g * u; more = true } else a[k] = m[k] }
      if (Math.abs(d) > 0.3) { a.turn += d * u; more = true } else a.turn = m.turn
      const g = (m.on ? 1.18 : 1) - a.s; if (Math.abs(g) > 0.004) { a.s += g * u; more = true } else a.s = m.on ? 1.18 : 1
    }
    return more
  }
  /** Yerdeki noktanın yüksekliği, harita biriminde */
  ground(x, y, t = this.level()) { const L = this.land; return this.solid && L ? L.high(x, y) * L.tall(t) + (L.dry(x, y) ? 0.12 : 0) : 0 }
  draw() {
    if (!this.cam || !this.w || this.turnOff) return
    const v = this.view, t = this.level(), cars = new Map()
    for (const [id, a] of this.at) {
      const X = a.x + a.sx / v.k, Y = a.y + a.sy / v.k, z = (a.land ? this.ground(X, Y, t) : 0) + (this.solid ? (a.arc * LIFT) / v.k : 0), e = v.pt(X, Y, z), x = e.x + a.ox, y = e.y + a.oy, [gx, gy] = v.ground(x, y, z)
      a.px0 = x; a.py0 = y; cars.set(id, { x: gx, y: gy, z, base: z - (this.solid ? (a.arc * LIFT) / v.k : 0), turn: a.turn, px: (a.px[0] + (a.px[1] - a.px[0]) * t) * a.s, home: [X, Y], far: Math.hypot(a.ox, a.oy) })
    }
    if (this.solid) this.stage?.frame(v, this.w, this.h, t, cars, LIFT / v.k, this.mute ? null : look(true, this.goal, this.w, this.h)); else this.paper?.(v)
    this.dress(v, t)
  }
  /** Etiketler taşıtlarının yanına gider. Kamera yürürken yalnız görünenler: görünmez tıklama alanları ve çekilmiş adlar durunca yerleşir */
  dress(v = this.view, t = this.level()) { const fast = this.solid && this.raf && this.going; for (const [key, el] of this.els) if (!fast || (key[0] !== "g" && !this.veiled)) this.stand(key, el, v, t) }
  /** Bakış çok değişecekse adlar çekilir; yeni bakışa yerleşince geri gelir */
  veil(k) { if (this.rested && !this.veiled && Math.abs(Math.log(k / this.rested.k)) > 0.34) { this.veiled = true; this.onVeil?.(true) } }
  /** Etiketin yeri: "g:" taşıt, "a:" adı, "p:" liman */
  stand(key, el, v, t) {
    if (!el) return
    const id = key.slice(2); let x, y
    if (key[0] === "p") { const g = el.__yer; if (!g) return; const e = v.pt(g[0], g[1], this.ground(g[0], g[1], t)); x = e.x; y = e.y } else { const a = this.at.get(id); if (!a) return; x = a.px0; y = a.py0 }
    const out = x < -90 || y < -60 || x > this.w + 90 || y > this.h + 60, to = out ? "translate(-999 -999)" : `translate(${x.toFixed(1)} ${y.toFixed(1)})`
    if (el.__to !== to) { el.__to = to; el.setAttribute("transform", to) }
  }
  /** Klavyeyle ekran dışındaki bir taşıta gelindiyse orayı ortalar */
  reach(id) { const a = this.at.get(id); if (a && (a.px0 < 40 || a.py0 < 40 || a.px0 > this.w - 70 || a.py0 > this.h - 130)) { this.chase(this.pin([a.x, a.y], this.w / 2, this.h / 2 + this.cam.oy)); return true } return false }
  close() { this.gone = true; cancelAnimationFrame(this.raf) }
}
