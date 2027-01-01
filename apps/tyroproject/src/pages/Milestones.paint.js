// Nehir ressamı: kâğıda oyulmuş yatak, geçmişte kuru mürekkep, küreden sonra ışıklı su. Çakıllar suyu yarar.
import { curve, rng } from "@tyro/ui"
import { NOW, PORTFOLIO, yarn } from "../state/index.js"
import { pebble } from "./Milestones.flow.js"

export const rgba = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`
export const blend = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
/** Öğenin temasındaki renkler [r,g,b]: yazdırırken aydınlık çerçeveden okunabilsin diye öğeden alınır */
export function palette(el) {
  const i = document.createElement("i"), g = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  i.style.display = "none"; el.append(i)
  const rgb = (c) => { i.style.color = c; g.clearRect(0, 0, 1, 1); g.fillStyle = getComputedStyle(i).color; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3) }
  const v = Object.fromEntries(["ink", "ink-2", "ink-3", "ink-4", "paper", "light", "light-hi", "light-ink", "well", "good", "warn", "bad"].map((n) => [n, rgb(`var(--ty-${n})`)]))
  const pr = Object.fromEntries(PORTFOLIO.map((p) => [p.id, { base: rgb(yarn(p.id)), hi: rgb(`color-mix(in oklab, ${yarn(p.id)} 52%, white)`), lo: rgb(`color-mix(in oklab, ${yarn(p.id)} 58%, black)`) }]))
  i.remove()
  return { ...v, pr, dark: v.paper[0] < 90 }
}
/** Tuvali yoğunluğa göre kur; flip: nehir aşağı akar (köşegen yansıması ışığı yine sol üstte bırakır) */
export function prepare(c, w, h, flip, dpr = Math.min(2, window.devicePixelRatio || 1)) {
  const W = Math.round(w * dpr), H = Math.round(h * dpr)
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  const g = c.getContext("2d")
  if (flip) g.setTransform(0, dpr, dpr, 0, 0, 0); else g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, flip ? h : w, flip ? w : h)
  g.dpr = dpr
  return g
}

/** Yatak ve akıntılar. rocks: [{ pr, x, u, r }] suyu yaran taşlar · glow: parlayan projeler (Set) ya da null · now: kürenin haftası */
export function paintWater(g, F, V, P, { rocks, glow, now = NOW, reveal = 1, skip = null }) {
  const { x, span, L, C } = V, a = span[0] - 1, b = span[1] + 1, X0 = x(now), dark = P.dark
  const edge = (f) => { const out = []; for (let w = a; w <= b + 0.01; w += 0.75) out.push([x(w), f(w)]); return out }
  const T = edge(V.top), B = edge(V.bottom), top = curve(T), bottom = curve(B), body = new Path2D(`${top}L${curve([...B].reverse()).slice(1)}Z`)
  g.save()
  // Kıyı: kâğıdın katmanları, suya doğru iner
  for (const [o, q] of [[7, 0.1], [17, 0.06], [32, 0.035]]) {
    g.strokeStyle = rgba(P.ink, dark ? q * 1.1 : q); g.lineWidth = 1
    g.stroke(new Path2D(curve(T.map(([p, q2], i) => [p, q2 - o - Math.sin(i * 0.8 + o) * o * 0.12])))); g.stroke(new Path2D(curve(B.map(([p, q2], i) => [p, q2 + o + Math.cos(i * 0.7 + o) * o * 0.12]))))
  }
  // Yatağın dibi: solda kuru, sağda ışık
  g.save(); g.clip(body)
  g.fillStyle = rgba(P.ink, dark ? 0.075 : 0.045); g.fillRect(0, 0, L, C)
  // Işık küreden yayılır: cephe yaydır, ilerledikçe dağılır
  const y0 = V.mid(now), R = C * 1.5, front = g.createRadialGradient(X0 + R, y0, R - 74, X0 + R, y0, R + 6), wash = g.createLinearGradient(X0, 0, L, 0)
  const wet = dark ? P.light : P["light-hi"]; wash.addColorStop(0, rgba(wet, dark ? 0.24 : 0.38)); wash.addColorStop(0.5, rgba(wet, dark ? 0.12 : 0.22)); wash.addColorStop(1, rgba(wet, dark ? 0.05 : 0.1))
  veil(g, L, C, dark, (q) => {
    q.fillStyle = wash; q.fillRect(0, 0, L, C)
    const pool = q.createRadialGradient(X0, y0, 6, X0, y0, Math.max(300, Math.min(620, (L - X0) * 0.62)))
    pool.addColorStop(0, rgba(P["light-hi"], dark ? 0.95 : 1)); pool.addColorStop(0.16, rgba(dark ? P.light : P["light-hi"], dark ? 0.6 : 0.62)); pool.addColorStop(0.5, rgba(dark ? P.light : P["light-hi"], dark ? 0.17 : 0.18)); pool.addColorStop(1, rgba(P["light-hi"], 0))
    q.fillStyle = pool; q.fillRect(0, 0, L, C)
    front.addColorStop(0, "#000"); front.addColorStop(1, "rgba(0,0,0,0)"); q.globalCompositeOperation = "destination-in"; q.fillStyle = front; q.fillRect(0, 0, L, C)
  })
  // Akıntı telleri
  g.lineJoin = "round"; g.lineCap = "round"
  for (const lane of F.lanes) if (!skip?.has(lane.pr)) paintLane(g, lane, V, P, { rocks, glow, X0, a, b })
  g.restore()
  // Oyuğun kenarı: üst kıyı gölge düşürür, alt kıyı ışık alır
  g.save(); g.clip(body)
  g.strokeStyle = "rgba(0,0,0,.9)"; g.lineWidth = 2; g.shadowColor = dark ? "rgba(0,0,0,.95)" : "rgba(20,16,48,.42)"; g.shadowBlur = 16 * g.dpr; g.shadowOffsetX = 3 * g.dpr; g.shadowOffsetY = 7 * g.dpr
  g.stroke(new Path2D(curve(T.map(([p, q]) => [p, q - 2.5])))); g.restore()
  g.strokeStyle = dark ? "rgba(255,255,255,.17)" : "rgba(255,255,255,.95)"; g.lineWidth = 1.6; g.stroke(new Path2D(curve(B.map(([p, q]) => [p, q + 0.8]))))
  g.strokeStyle = rgba(P.ink, dark ? 0.34 : 0.2); g.lineWidth = 0.9; g.stroke(new Path2D(top)); g.strokeStyle = rgba(P.ink, 0.1); g.stroke(new Path2D(bottom))
  g.restore()
  if (reveal < 1) shroud(g, P, V, X0, reveal)
}
/** Açılışta ışığın ulaştığı iki uç. → { far, back, seen(x): 0..1 } */
export const SOFT = 200
export function dawn(V, X0, q) {
  const far = X0 + (V.L - X0 + SOFT) * q, back = X0 - (X0 + SOFT) * q, c = (v) => Math.min(1, Math.max(0, v))
  return { far, back, seen: (x) => (q >= 1 ? 1 : x >= X0 ? c((far - x) / SOFT) : c((x - back) / SOFT)) }
}
/** Cephenin ötesi karanlık: su, küreden yürüyen ışıkla görünür */
function shroud(g, P, V, X0, q) {
  const { L, C } = V, { far, back } = dawn(V, X0, q)
  g.save(); g.globalCompositeOperation = "destination-out"
  for (const [a, b, s] of [[far - SOFT, far, 1], [back + SOFT, back, -1]]) { const f = g.createLinearGradient(a, 0, b, 0); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "#000"); g.fillStyle = f; if (s > 0) g.fillRect(a, 0, Math.max(0, L - a + 40), C); else g.fillRect(-40, 0, Math.max(0, a + 40), C) }
  g.globalCompositeOperation = "source-atop"
  const v = (1 - q) * Math.min(1, q * 5), f = g.createLinearGradient(far - SOFT * 1.6, 0, far, 0); for (const [t, k] of [[0, 0], [0.55, 0.6], [1, 0]]) f.addColorStop(t, rgba(P.dark ? P["light-hi"] : P.light, k * v)); g.fillStyle = f; g.fillRect(far - SOFT * 1.6, 0, SOFT * 1.6, C)
  g.restore()
}
let spare
/** Işığı ayrı tuvalde maskele, sonra suya koy (yarı çözünürlük yeter) */
function veil(g, L, C, lit, paint) {
  spare ??= document.createElement("canvas")
  const k = 0.5, q = spare.getContext("2d")
  g.save(); if (lit) g.globalCompositeOperation = "lighter"
  spare.width = Math.ceil(L * k); spare.height = Math.ceil(C * k); q.setTransform(k, 0, 0, k, 0, 0); paint(q)
  g.drawImage(spare, 0, 0, L, C); g.restore()
}
const seeds = new Map()
const strands = (pr) => { if (!seeds.has(pr)) { const r = rng(`akinti:${pr}`); seeds.set(pr, Array.from({ length: 22 }, (_, i) => ({ v: ((i + 0.5) / 22) * 2 - 1 + r.between(-0.035, 0.035), q: r.between(0.45, 1), t: r.between(0.5, 1.3), cut: i === 11 ? 0.6 : r.between(1, 9), f: r.between(0.5, 1.1), p: r.between(0, 6.28) }))) } return seeds.get(pr) }
/** Tek akıntı: taş sürüklenirken yalnız onunki yeniden çizilir */
export function paintLane(g, lane, V, P, { rocks, glow, X0 = V.x(NOW), a = V.span[0] - 1, b = V.span[1] + 1 }) {
  const { x, L } = V, c = P.pr[lane.pr], on = !glow || glow.has(lane.pr), dark = P.dark, hot = glow && on
  const near = rocks.filter((s) => Math.abs(s.u - V.at(lane.pr, x.invert(s.x))) < V.half(lane.pr, x.invert(s.x)) + s.r * 2.4)
  const tone = blend(c.base, P.light, hot ? 0 : 0.12), k = (glow ? (on ? 1.7 : 0.3) : 1) * (dark ? 0.85 : 1), grad = g.createLinearGradient(0, 0, L, 0), n = Math.min(0.995, Math.max(0.001, X0 / L))
  grad.addColorStop(0, rgba(P["ink-3"], 0.16 * k)); grad.addColorStop(Math.max(0, n - 0.03), rgba(P["ink-2"], 0.36 * k)); grad.addColorStop(Math.min(1, n + 0.05), rgba(tone, 0.6 * k)); grad.addColorStop(1, rgba(tone, 0.4 * k))
  g.strokeStyle = grad; g.save(); if (dark) g.globalCompositeOperation = "lighter"
  const grid = []
  for (let px = x(a); px <= x(b); px += 5) { const w = x.invert(px), h = V.half(lane.pr, w); grid.push([px, w, h, h < 0.5 ? 0 : V.at(lane.pr, w)]) }
  for (const s of strands(lane.pr)) {
    g.beginPath(); g.globalAlpha = s.q; g.lineWidth = s.t * (hot ? 1.25 : 1)
    let pen = false
    for (const [px, w, h, y] of grid) {
      if (h < s.cut) { pen = false; continue }
      let u = y + s.v * h * 0.95 + Math.sin(w * s.f + s.p) * Math.min(1.5, h * 0.12)
      for (const o of near) { const dx = (px - o.x) / (o.r * 1.8); if (dx > 2.5 || dx < -2.5) continue; const du = u - o.u; u += Math.tanh(du / (o.r * 0.6)) * o.r * 1.15 * Math.exp(-dx * dx) * Math.exp(-Math.abs(du) / (o.r * 1.6)) }
      if (pen) g.lineTo(px, u); else { g.moveTo(px, u); pen = true }
    }
    g.stroke()
  }
  g.restore()
}

/** Kayma izi: ilk sözden bugüne oyulan yatak, eski yerlerde taşın kalıbı. path: [{ x, u }], son nokta taşın kendisi */
export function paintTrail(g, P, id, pr, path, r, on = 1) {
  if (path.length < 2 || Math.abs(path.at(-1).x - path[0].x) < 2) return
  const line = new Path2D(curve(path.map((p) => [p.x, p.u]))), shape = pebble(id), dark = P.dark, c = P.pr[pr], deep = rgba(blend(P.paper, dark ? c.base : c.lo, dark ? 0.3 : 0.4)), floor = rgba(blend(P.paper, c.base, dark ? 0.46 : 0.2))
  g.save(); g.globalAlpha = on; g.lineCap = "round"
  // Oluk: üst kenarı gölgede, alt kenarı ışıkta, dibi pürüzlü
  g.strokeStyle = dark ? "rgba(255,255,255,.2)" : "rgba(255,255,255,.95)"; g.lineWidth = r * 1.02; g.save(); g.translate(0.5, 1.3); g.stroke(line); g.restore()
  g.strokeStyle = deep; g.lineWidth = r * 1.02; g.stroke(line)
  g.strokeStyle = floor; g.lineWidth = r * 0.8; g.save(); g.translate(0.4, 1.2); g.stroke(line); g.restore()
  for (const o of [-0.16, 0.14]) { g.save(); g.translate(0, o * r + 1); g.strokeStyle = rgba(P.ink, dark ? 0.24 : 0.2); g.lineWidth = 0.7; g.stroke(line); g.restore() }
  for (const p of path.slice(0, -1)) {
    const hole = trace(shape, p.x, p.u, r * 0.96)
    g.fillStyle = floor; g.fill(hole)
    g.save(); g.clip(hole); g.strokeStyle = "#000"; g.lineWidth = 2; g.shadowColor = dark ? "#000" : "rgba(15,12,40,.85)"; g.shadowBlur = 5 * g.dpr; g.shadowOffsetX = 1.5 * g.dpr; g.shadowOffsetY = 3 * g.dpr; g.stroke(trace(shape, p.x, p.u, r + 1.6)); g.restore()
    g.strokeStyle = dark ? "rgba(255,255,255,.22)" : rgba(P.ink, 0.22); g.lineWidth = 0.8; g.stroke(hole)
  }
  g.restore()
}
const trace = (shape, x, u, r) => { const p = new Path2D(), n = shape.pts.length, at = (i) => { const q = shape.pts[(i + n) % n]; return [x + q[0] * r, u + q[1] * r] }; let [ax, ay] = at(0), [bx, by] = at(1); p.moveTo((ax + bx) / 2, (ay + by) / 2); for (let i = 1; i <= n; i++) { [ax, ay] = at(i); [bx, by] = at(i + 1); p.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2) } return p }

/** Olası günler: her zerre bir deneme. Taşın sağındakiler söze yetişmeyen denemeler */
export function paintSpray(g, P, s, days, V, on = 1) {
  const r = rng(`kopuk:${s.id}`), dark = P.dark
  g.save(); if (dark) g.globalCompositeOperation = "lighter"
  const early = new Path2D(), late = new Path2D()
  for (let i = 0; i < days.length; i++) {
    const d = days[i], out = d > s.d, px = V.x(d / 7) + r.between(-0.5, 0.5) * (V.per / 7 + 1), u = V.at(s.pr, d / 7) + r.gauss() * s.r * 0.42 * (0.7 + Math.min(1, Math.abs(px - s.x) / 60) * 0.5), q = out ? 1.05 : 0.8, p = out ? late : early
    p.moveTo(px + q, u); p.arc(px, u, q, 0, 7)
  }
  g.fillStyle = rgba(P["ink-3"], 0.2 * on); g.fill(early); g.fillStyle = rgba(dark ? P["light-hi"] : P["light-ink"], (dark ? 0.6 : 0.68) * on); g.fill(late)
  g.restore()
}

/** Çakıl. s: { id, pr, x, u, r, done, last, on, lift } */
export function paintStone(g, P, s) {
  const c = P.pr[s.pr], shape = pebble(s.id), { x, r } = s, lift = s.lift ?? 0, u = s.u - lift * 5, dark = P.dark, path = trace(shape, x, u, r)
  const [hi, base, lo] = s.done ? (dark ? [[122, 122, 138], [70, 70, 82], [34, 34, 42]] : [[150, 150, 164], [92, 92, 106], [44, 44, 56]]) : [c.hi, c.base, c.lo]
  g.save(); g.globalAlpha = s.on ?? 1
  g.save(); g.shadowColor = dark ? "rgba(0,0,0,.85)" : `rgba(18,14,46,${s.done ? 0.3 : 0.46})`; g.shadowBlur = (r * 0.7 + lift * 12) * g.dpr; g.shadowOffsetX = (r * 0.16 + lift * 3) * g.dpr; g.shadowOffsetY = (r * 0.36 + lift * 9) * g.dpr; g.fillStyle = rgba(lo); g.fill(path); g.restore()
  const f = g.createRadialGradient(x - r * 0.42, u - r * 0.5, r * 0.08, x + r * 0.08, u + r * 0.1, r * 1.25)
  f.addColorStop(0, rgba(hi)); f.addColorStop(0.42, rgba(base)); f.addColorStop(1, rgba(lo)); g.fillStyle = f; g.fill(path)
  g.save(); g.clip(path)
  if (s.last && !s.done) { g.strokeStyle = "rgba(255,255,255,.82)"; g.lineWidth = r * 0.2; g.beginPath(); g.ellipse(x + r * shape.vein * 0.5, u + r * 1.5, r * 1.9, r * 1.62, shape.vein * 0.4, 0, 7); g.stroke() }
  for (const [a, b, q] of shape.specks) { g.fillStyle = a > 0 ? "rgba(255,255,255,.24)" : "rgba(0,0,0,.16)"; g.beginPath(); g.arc(x + a * r, u + b * r, q * r, 0, 7); g.fill() }
  // Yansıyan ışık: altta sudan, üstte küreden
  const under = g.createLinearGradient(0, u + r * 0.2, 0, u + r); under.addColorStop(0, "rgba(255,255,255,0)"); under.addColorStop(1, s.done ? "rgba(255,255,255,.1)" : rgba(P["light-hi"], 0.5)); g.fillStyle = under; g.fillRect(x - r * 1.2, u, r * 2.4, r * 1.2)
  g.restore()
  g.fillStyle = `rgba(255,255,255,${s.done ? 0.26 : 0.62})`; g.beginPath(); g.ellipse(x - r * 0.33, u - r * 0.42, r * 0.27, r * 0.13, -0.6, 0, 7); g.fill()
  g.restore()
}
/** Kor halka: kayabilecek taşın çevresi. Halkanın dolu kısmı olasılık kadardır (late 0..1), tepeden saat yönünde. q: açılış */
export const collar = (r) => r * 1.2 + 4.5
export function paintRisk(g, P, s, flip, q = 1) {
  const R = collar(s.r), u = s.u - (s.lift ?? 0) * 5, from = flip ? Math.PI : -Math.PI / 2, turn = (flip ? -1 : 1) * Math.PI * 2, arc = (k) => { const p = new Path2D(); p.arc(s.x, u, R, from, from + turn * k, flip); return p }, full = new Path2D(), late = arc(Math.min(0.9999, s.late * q))
  full.arc(s.x, u, R, 0, 7)
  g.save(); g.globalAlpha = (s.on ?? 1) * q; g.lineCap = "round"
  const glow = g.createRadialGradient(s.x, u, s.r * 0.8, s.x, u, R * 1.9); glow.addColorStop(0, rgba(P.bad, P.dark ? 0.5 : 0.36)); glow.addColorStop(0.45, rgba(P.bad, P.dark ? 0.2 : 0.15)); glow.addColorStop(1, rgba(P.bad, 0))
  g.save(); if (P.dark) g.globalCompositeOperation = "lighter"; g.fillStyle = glow; g.beginPath(); g.arc(s.x, u, R * 1.9, 0, 7); g.fill(); g.restore()
  g.strokeStyle = rgba(P.paper, P.dark ? 0.72 : 0.9); g.lineWidth = 4.6; g.stroke(full)
  g.strokeStyle = rgba(P.bad, 0.26); g.lineWidth = 2; g.stroke(full)
  g.save(); g.shadowColor = P.dark ? "rgba(0,0,0,.8)" : "rgba(60,10,20,.4)"; g.shadowBlur = 2.5 * g.dpr; g.shadowOffsetX = 0.6 * g.dpr; g.shadowOffsetY = 1.4 * g.dpr; g.strokeStyle = rgba(P.bad); g.lineWidth = 2.5; g.stroke(late); g.restore()
  g.restore()
}
/** Halka: itilen taştan suya yayılan dalga (q: 0..1) */
export function paintRing(g, P, s, q) { for (const o of [0, 0.28]) { const t = q - o; if (t <= 0 || t >= 1) continue; g.strokeStyle = rgba(P.dark ? P["light-hi"] : P.light, 0.6 * (1 - t) ** 1.4); g.lineWidth = 1.6 * (1 - t) + 0.4; g.beginPath(); g.ellipse(s.x, s.u + 1, s.r * (1.1 + t * 2), s.r * (0.95 + t * 1.6), 0, 0, 7); g.stroke() } }
/** Bağ: iki taş arasında gerilen ip. room: aradaki fazla gün; azaldıkça gerilir */
export function paintBond(g, P, a, b, room, on = 1, hot = false) {
  const slack = Math.min(1, Math.max(0, room) / 34), lift = 16 + slack * 46, mx = (a.x + b.x) / 2, top = Math.min(a.u, b.u) - lift, d = `M${a.x} ${a.u - a.r * 0.5}C${a.x + (mx - a.x) * 0.5} ${top} ${b.x - (b.x - mx) * 0.5} ${top} ${b.x} ${b.u - b.r * 0.5}`, p = new Path2D(d), tone = room < 0 ? P.bad : hot ? (P.dark ? P["light-hi"] : P["light-ink"]) : P["ink-2"]
  g.save(); g.lineCap = "round"; g.globalAlpha = on
  g.save(); g.translate(4, 10); g.strokeStyle = P.dark ? "rgba(0,0,0,.55)" : "rgba(20,16,48,.16)"; g.lineWidth = 2.6; g.stroke(p); g.restore()
  g.strokeStyle = rgba(P.paper, hot ? 0.9 : 0.6); g.lineWidth = hot ? 4 : 2.6; g.stroke(p); g.strokeStyle = rgba(tone, hot || room < 0 ? 1 : 0.62); g.lineWidth = hot ? 1.8 : 1; g.stroke(p)
  for (const q of [a, b]) { g.fillStyle = rgba(P.paper); g.beginPath(); g.arc(q.x, q.u - q.r * 0.5, 2.7, 0, 7); g.fill(); g.fillStyle = rgba(tone); g.beginPath(); g.arc(q.x, q.u - q.r * 0.5, 1.7, 0, 7); g.fill() }
  g.restore()
}
