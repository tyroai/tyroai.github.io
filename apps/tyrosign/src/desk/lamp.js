// Lamba: masanın tek ışığı. İmleci izler; her nesnenin gölgesi lambadan uzağa, yüksekliği kadar düşer (gerçek geometri).
// React'e dokunmadan çalışır: yalnız bir şey kıpırdarken döner, durunca uyur.
import { clamp, isCalm } from "@tyro/ui"

const TALL = 640 // lambanın masadan yüksekliği, px
export function createLamp() {
  const items = new Map(), ears = new Set(), tweens = new Set()
  let stage = null, w = 0, h = 0, u = 1, raf = 0, last = 0, home = { x: 0.16, y: -0.12 }, held = false, aim = null, low = false
  const pos = { x: 0, y: 0 }, goal = { x: 0, y: 0 }

  const spring = (o, k, v, to, stiff, damp, dt) => { o[v] += (stiff * (to - o[k]) - damp * o[v]) * dt; o[k] += o[v] * dt; if (Math.abs(to - o[k]) < 0.02 && Math.abs(o[v]) < 0.4) { o[k] = to; o[v] = 0; return false } return true }
  function draw(it) {
    const up = it.z * u + it.lift * 62 * u + Math.max(0, it.hop) + (it.air ?? 0) * u, dx = it.x - pos.x, dy = it.y - pos.y, k = up / (TALL * u - Math.min(up, 420 * u)), far = Math.hypot(dx, dy) || 1, near = clamp(1.25 - far / (1500 * u), 0.55, 1)
    it.el.style.transform = `translate3d(${it.x - it.w * it.ax}px,${it.y - it.h / 2}px,0)`
    it.body.style.transform = `perspective(${1100 * u}px) rotateX(${(-it.ty).toFixed(2)}deg) rotateY(${it.tx.toFixed(2)}deg) rotate(${it.rot.toFixed(3)}deg) scale(${(1 + up * 0.0007).toFixed(4)})`
    if (it.cast) { it.cast.style.transform = `translate3d(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px,0) rotate(${it.rot.toFixed(3)}deg)`; it.cast.style.opacity = (near * (1 - 0.62 * it.lift)).toFixed(3) }
    if (it.far) { it.far.style.transform = `translate3d(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px,0) rotate(${it.rot.toFixed(3)}deg) scale(1.02)`; it.far.style.opacity = (near * clamp(0.34 + it.lift * 0.66 + (it.air ?? 0) / 90, 0, 1)).toFixed(3) }
    const lx = -dx / far, ly = -dy / far, s = Math.min(1, far / (220 * u)), a = (-it.rot * Math.PI) / 180
    it.lx = lx * s; it.ly = ly * s
    // Işık yönü nesnenin kendi eksenine çevrilir: kenar parlaması doğru kenara düşer
    it.el.style.setProperty("--lx", ((lx * Math.cos(a) - ly * Math.sin(a)) * s).toFixed(3)); it.el.style.setProperty("--ly", ((lx * Math.sin(a) + ly * Math.cos(a)) * s).toFixed(3))
    if (it.gloss) it.gloss.style.transform = `translate3d(${(-dx + it.w / 2 - 300 * u).toFixed(1)}px,${(-dy + it.h / 2 - 300 * u).toFixed(1)}px,0)`
    // Gece kâğıdı yalnız lamba aydınlatır: uzaklaştıkça ve ters yüzünde kararır
    if (it.shade) { it.shade.style.opacity = clamp((far / u - 260) / 1250, 0.04, 0.78).toFixed(3); it.shade.style.setProperty("--la", `${((Math.atan2(-ly, -lx) * 180) / Math.PI + 90 - it.rot).toFixed(1)}deg`) }
    it.after?.(it)
  }
  function tick(t) {
    raf = 0
    const span = Math.min(0.12, (t - last) / 1000 || 0.016), steps = Math.max(1, Math.round(span / 0.017)), dt = span / steps; last = t
    let busy = false, lit = false
    for (const x of tweens) { const p = clamp((t - x.t0) / x.ms, 0, 1); if (t >= x.t0) x.f(x.ease(p), p); if (p >= 1) { tweens.delete(x); x.done() } busy = true }
    const gx = goal.x - pos.x, gy = goal.y - pos.y
    if (Math.abs(gx) + Math.abs(gy) > 0.4) { const e = isCalm() ? 1 : 1 - Math.exp(-span * (aim ? 6 : held ? 9 : 3.2)); pos.x += gx * e; pos.y += gy * e; busy = lit = true }
    for (const it of items.values()) {
      let a, b, c, r, d
      for (let n = 0; n < steps; n++) {
      a = spring(it, "x", "vx", it.gx, it.held ? 620 : 210, it.held ? 40 : 25, dt); b = spring(it, "y", "vy", it.gy, it.held ? 620 : 210, it.held ? 40 : 25, dt); c = spring(it, "lift", "vl", it.up, 190, 19, dt); r = spring(it, "rot", "vr", it.gr + (it.held ? clamp(it.vx * 0.006, -7, 7) : 0), 120, 15, dt)
      it.tx += ((it.held ? clamp(it.vx * 0.013, -15, 15) : 0) - it.tx) * Math.min(1, dt * 11); it.ty += ((it.held ? clamp(it.vy * 0.013, -15, 15) : 0) - it.ty) * Math.min(1, dt * 11)
      d = Math.abs(it.tx) + Math.abs(it.ty) > 0.05
      if (it.jolt && t >= it.jolt.at) { it.vh = it.jolt.v; it.vr += it.jolt.r; it.jolt = null }
      if (it.jolt || it.vh || it.hop > 0) { it.vh -= 1500 * u * dt; it.hop += it.vh * dt; if (it.hop <= 0) { it.hop = 0; it.vh = Math.abs(it.vh) > 90 ? -it.vh * 0.32 : 0 } d = true }
      }
      if (a || b || c || r || d || lit || it.dirty) { it.dirty = false; draw(it) }
      busy = busy || a || b || c || r || d
    }
    for (const f of ears) if (f(pos, t, span, lit)) busy = true
    if (busy) wake()
  }
  const wake = () => { if (!raf) { if (!last || performance.now() - last > 80) last = performance.now() - 16; raf = requestAnimationFrame(tick) } }
  const rest = () => { held = false; if (aim) return; goal.x = home.x * w; goal.y = home.y * h; wake() }
  return {
    items, pos, wake,
    get u() { return u }, get size() { return { w, h } },
    mount(el) { stage = el }, stage: () => stage, stop() { cancelAnimationFrame(raf); raf = 0; tweens.clear(); items.clear(); ears.clear() },
    resize(W, H, U) { const first = !w; w = W; h = H; u = U; if (!held) { goal.x = home.x * w; goal.y = home.y * h } if (first) { pos.x = low ? -0.5 * w : goal.x; pos.y = low ? -0.18 * h : goal.y; low = false } for (const it of items.values()) it.dirty = true; wake() },
    point(cx, cy) { const r = stage.getBoundingClientRect(); held = true; if (aim) return; goal.x = cx - r.left; goal.y = cy - r.top; wake() },
    /** Işığı bir yere topla (mühür anı); null bırakır */
    aim(p) { aim = p; if (p) { goal.x = p.x; goal.y = p.y; wake() } else rest() },
    /** Açılış: lamba kenardan, alçaktan gelir; gölgeler uzun başlar, yerine varınca kısalır */
    rise() { low = true },
    rest, home(x, y) { home = { x, y }; if (!held) rest() },
    /** f(konum, zaman, dt, ışıkKıpırdadı) → true dönerse döngü sürer */
    listen(f) { ears.add(f); wake(); return () => ears.delete(f) },
    add(it) { Object.assign(it, { vx: 0, vy: 0, lift: 0, vl: 0, up: 0, vr: 0, tx: 0, ty: 0, hop: 0, vh: 0, lx: -0.5, ly: -0.5, dirty: true }); items.set(it.id, it); wake(); return () => items.delete(it.id) },
    get: (id) => items.get(id),
    /** Sarsıntı: noktadan dışa yayılır, her nesne sırası gelince masadan sıçrar */
    shock(x, y, power = 1, skip = []) { const t = performance.now(); for (const it of items.values()) { if (skip.includes(it.id)) continue; const d = Math.hypot(it.x - x, it.y - y); it.jolt = { at: t + d / (1.5 * u), v: (250 * power * u) / (1 + d / (620 * u)), r: ((it.x > x ? 1 : -1) * 16 * power) / (1 + d / (400 * u)) } } wake() },
    /** await tween(ms, (p) => …, eğri, gecikme) */
    tween: (ms, f, ease = (p) => 1 - (1 - p) ** 3, delay = 0) => new Promise((done) => { tweens.add({ t0: performance.now() + delay, ms, f, ease, done }); wake() }),
  }
}
