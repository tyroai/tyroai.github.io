// Çarkın sahnesi: üst üste kesilmiş dokuz kâğıt katman, dibinde ışık. Her katman bir aile, kalınlığı o haftanın satışı.
// Küreye kadar mürekkep, küreden sonra ışık. Çark döner, seçilen hafta kürenin baktığı yöne gelir ve ışığı ürünlere dağılır.
import { clamp, isCalm } from "@tyro/ui"
import { alpha, mix, smooth } from "../ufuk/paint.js"
import { ball, blend } from "./Products.ball.js"

/** Kahraman rakamın sağ alt köşesi (sahneye göre) */
const HERO = [288, 132]
const TAU = Math.PI * 2, ink5 = ["#fbfbfc", "#d6d6dd", "#a3a3af", "#666673", "#2b2b36"]
const TONES = { light: { past: ink5, next: ["#fffaf0", "#ffe6ba", "#ffc873", "#f2a33a", "#cf7f16"] }, dark: { past: ["#f0f0f5", "#b4b4c2", "#72727f", "#3c3c47", "#1e1e25"], next: ["#fff2d6", "#ffd28c", "#dd8f2c", "#87500f", "#3b250b"] } }
const ramp = (list, t) => { const x = clamp(t, 0, 1) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)); return blend(list[i], list[i + 1], x - i) }
const wrap = (d) => d - Math.round(d)
function pull(s, to, dt, k = 150, d = 23) { s.v += (k * (to - s.x) - d * s.v) * dt; s.x += s.v * dt; if (Math.abs(to - s.x) < 2e-4 && Math.abs(s.v) < 2e-3) { s.x = to; s.v = 0; return true } return false }
const spring = (x) => ({ x, v: 0 })

/**
 * onTurn(P): çark döndükçe sürekli konum (yıl sırası + yılın payı) · onPlace: küre ve ürün satırlarının yeri
 * size(w, h, fit): fit verilirse telefon düzeni, çarkın yarıçapı odur · goal(): dönmekte olan çarkın varacağı yer (adım ona eklenir)
 */
export function createWheel(canvas, { onTurn, onPlace }) {
  const calm = isCalm(), S = { w: 0, h: 0, rings: [], year: 0, years: 1, pos: 0, goal: 0, vel: 0, held: false, edge: spring(1), focus: null, fade: spring(0), ghosts: [], trail: spring(0), side: null, listX: spring(0), rows: new Map(), born: 0, max: 1, late: 0 }
  let id = 0, last = 0
  const wake = () => { if (!id) { last = performance.now(); id = requestAnimationFrame(frame) } }
  /** Çarkın yeri. Geniş sahnede kahraman rakamın köşesine (HERO) ve ürün listesine değmeyecek kadar büyür */
  const geo = () => {
    const phone = S.fit > 0, room = S.w - (S.side?.x ?? 0), cy = phone ? 158 + S.fit : S.h * 0.472, place = (r) => Math.max(r + 60, Math.min(room * 0.4, S.listX.x - r - 96)), most = Math.min(S.h * 0.378, S.w * 0.28, 440, (room - 350) / 2)
    let R = phone ? S.fit : most, cx = phone ? S.w / 2 : place(R)
    if (!phone) for (let i = 0; i < 4; i++) { R = Math.max(24, Math.min(most, Math.hypot(Math.max(0, cx - HERO[0]), cy - HERO[1]) - 8)); cx = place(R) }
    return { phone, R, r0: R * 0.27, cx, cy, face: phone ? Math.PI / 2 : 0 }
  }
  const scaleOf = (G) => (G.R - G.r0) / S.max
  /** Haftanın payı → ekrandaki açı */
  const angle = (G, t) => G.face + TAU * (t - S.pos)
  const edgeAt = (k, t, G) => { const x = ((t % 1) + 1) % 1 * 52 - 0.5, i = Math.floor(x), f = x - i; let s = 0; for (let j = 0; j <= k; j++) { const v = S.rings[j].cur; s += mix(v[(i + 52) % 52], v[(i + 1) % 52], f) } return G.r0 + s * scaleOf(G) }
  const at = (G, t, r) => { const a = angle(G, t); return [G.cx + Math.cos(a) * r, G.cy + Math.sin(a) * r] }

  function set(next) {
    const { rings, ...rest } = next
    if (rings) { S.rings = rings.map((r, i) => ({ ...r, cur: S.rings[i]?.cur ?? (calm ? Float32Array.from(r.v) : new Float32Array(52).fill(r.mean * 0.5)) })); S.morph = true }
    if (next.rows) { for (const r of S.rows.values()) r.out = true; next.rows.forEach((r, i) => { const o = S.rows.get(r.code) ?? { code: r.code, y: spring(i + 0.6), thick: spring(0), a: spring(0) }; Object.assign(o, { i, share: r.share, out: false }); S.rows.set(r.code, o) }) }
    const { rows: _, right, listX, ...plain } = rest; Object.assign(S, plain)
    if (right !== undefined) { S.toSide = right; S.toList = listX; if (!S.side) S.side = spring(right); if (Math.abs(S.listX.x - listX) > 600 || !S.w) S.listX.x = listX }
    if (!S.born && S.rings.length) { S.born = calm ? -1e9 : performance.now(); S.edge.x = S.cut; S.pos = S.goal }
    wake()
  }
  const size = (w, h, fit = 0) => { const k = Math.min(2, devicePixelRatio || 1); Object.assign(S, { w, h, k, fit }); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); if (S.born) draw(performance.now()); wake() }
  /** Haftaya dön (P: yıl sırası + pay); kısa yoldan, yaylanarak */
  const turn = (P) => { S.goal = P; wake() }
  const grab = (px, py) => { const G = geo(); S.held = { a: Math.atan2(py - G.cy, px - G.cx), P: S.pos, sum: 0, t: performance.now(), vel: 0 } }
  const drag = (px, py) => { const G = geo(), h = S.held, a = Math.atan2(py - G.cy, px - G.cx), t = performance.now(), d = wrap((a - h.a) / TAU); h.a = a; h.sum += Math.abs(d); h.P = clamp(h.P - d, 0.002, S.years - 0.002); h.vel = mix(h.vel, -d / Math.max(0.004, (t - h.t) / 1000), 0.35); h.t = t; S.pos = S.goal = h.P; onTurn(S.pos); wake(); return h.sum }
  const release = () => { const h = S.held; S.held = false; if (!h) return S.pos; const throwTo = performance.now() - h.t < 60 ? h.vel * 0.22 : 0; S.vel = h.vel * 0.6; return clamp(S.pos + throwTo, 0.002, S.years - 0.002) }
  /** Noktadaki halka ve hafta */
  const hit = (px, py) => { const G = geo(), r = Math.hypot(px - G.cx, py - G.cy); if (r < G.r0 * 0.96 || r > G.R + 10 || !S.rings.length) return null; const t = ((wrap((Math.atan2(py - G.cy, px - G.cx) - G.face) / TAU) + S.pos) % 1 + 1) % 1; for (let k = 0; k < S.rings.length; k++) if (r <= edgeAt(k, t, G)) return { k, slot: Math.min(51, Math.floor(t * 52)), x: px, y: py }; return null }
  const over = (px, py) => { const G = geo(); return Math.hypot(px - G.cx, py - G.cy) < G.R + 46 }

  function frame(t) {
    const dt = Math.min(0.032, (t - last) / 1000); last = t
    let quiet = true
    const step = (s, to, k, d) => { if (calm) { s.x = to; s.v = 0 } else if (!pull(s, to, dt, k, d)) quiet = false }
    if (!S.held) { const q = { x: S.pos, v: S.vel }, was = S.pos; step(q, S.goal, 120, 20); S.pos = q.x; S.vel = q.v; if (Math.abs(was - S.pos) > 1e-6) onTurn(S.pos) } else quiet = false
    step(S.edge, S.cut, 46, 13.5); step(S.side, S.toSide, 110, 21); step(S.listX, S.toList, 110, 21); step(S.fade, S.focus != null ? 1 : 0, 190, 26); step(S.trail, S.ghosts.length ? 1 : 0)
    if (S.morph) { const k = calm ? 1 : 1 - Math.exp(-dt / 0.17); let m = 0; for (const r of S.rings) for (let i = 0; i < 52; i++) { const d = r.v[i] - r.cur[i]; r.cur[i] += d * k; m = Math.max(m, Math.abs(d) / S.max) } if (m < 2e-4) S.morph = false; else quiet = false }
    for (const r of S.rows.values()) { step(r.y, r.i ?? 0, 130, 21); step(r.thick, r.out ? 0 : r.share); step(r.a, r.out ? 0 : 1, 150, 24); if (r.out && r.a.x < 0.01) S.rows.delete(r.code) }
    draw(t)
    if (t - S.born < 1400) quiet = false
    id = quiet ? 0 : requestAnimationFrame(frame)
  }

  /** Kapalı yumuşak çizgi: 52 noktadan geçer */
  function loop(G, radius, grow = 1) {
    const p = [], path = new Path2D()
    for (let i = 0; i < 52; i++) p.push(at(G, (i + 0.5) / 52, mix(G.r0 * 0.9, radius(i), grow)))
    path.moveTo(...p[0])
    for (let i = 0; i < 52; i++) { const a = p[(i + 51) % 52], b = p[i], c = p[(i + 1) % 52], d = p[(i + 2) % 52]; path.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]) }
    path.closePath()
    return path
  }
  function draw(t) {
    const { w, h, c, dark, rings } = S
    if (!w || !c || !rings.length) return
    const g = canvas.getContext("2d"), G = geo(), n = rings.length, scale = scaleOf(G), age = t - S.born, tone = TONES[dark ? "dark" : "light"], cut = clamp(S.edge.x, 0, 1), start = angle(G, 0); S.late = smooth((age - 640) / 560)
    g.setTransform(S.k, 0, 0, S.k, 0, 0); g.clearRect(0, 0, w, h)
    const paths = [], sums = new Float32Array(52)
    for (let k = 0; k < n; k++) { const grow = smooth((age - 20 - k * 34) / 780); for (let i = 0; i < 52; i++) sums[i] += rings[k].cur[i]; const at2 = sums.slice(); paths.push(loop(G, (i) => G.r0 + at2[i] * scale, grow)) }
    glow(g, G, cut); if (!G.phone) fan(g, G)
    // Çarkın kâğıda düşen gölgesi
    g.save(); g.shadowColor = dark ? "rgba(0,0,0,.8)" : "rgba(28,20,8,.34)"; g.shadowBlur = 44 * S.k; g.shadowOffsetX = 12 * S.k; g.shadowOffsetY = 24 * S.k; g.fillStyle = ramp(tone.past, 0.9); g.fill(paths[n - 1]); g.restore()
    const conic = (a, b) => { const q = g.createConicGradient(start, G.cx, G.cy), e = 0.012; if (cut <= 0.001) { q.addColorStop(0, b); q.addColorStop(1, b); return q } q.addColorStop(0, a); q.addColorStop(clamp(cut - e, 0, 1), a); if (cut < 0.999) { q.addColorStop(clamp(cut + e, 0, 1), b); q.addColorStop(1, b) } else q.addColorStop(1, a); return q }
    for (let k = n - 1; k >= 0; k--) {
      const u = (k + 1) / n, off = S.focus != null && S.focus !== k ? S.fade.x * 0.68 : 0, on = S.focus === k ? S.fade.x : 0, tint = (list) => blend(blend(ramp(list, u), c.paper, off), list[2], on * 0.5)
      // Gece çark bir fenerdir: dipteki ışık her kâğıdın kesik kenarına vurur, dışa doğru söner
      if (dark && k < n - 1) { g.save(); g.clip(paths[k + 1]); g.globalCompositeOperation = "lighter"; const near = 1 - 0.55 * u; for (const [lw, a] of [[58, 0.03], [46, 0.035], [36, 0.045], [27, 0.055], [19, 0.07], [12, 0.1], [7, 0.13], [3, 0.38]]) { g.strokeStyle = conic(`rgba(214,214,232,${a * 0.5 * near})`, alpha(c.hi, a * near)); g.lineWidth = lw; g.stroke(paths[k]) } g.restore() }
      g.fillStyle = conic(tint(tone.past), tint(tone.next)); g.fill(paths[k])
      // Üstteki kâğıdın kenarı sol üstten gölge düşürür, karşı kenar ışığı yakalar
      g.save(); g.clip(paths[k]); g.lineJoin = "round"
      g.translate(3.2, 4.4); for (const [lw, a] of [[22, 0.022], [17, 0.03], [13, 0.036], [9.5, 0.045], [6.5, 0.055], [3.5, 0.085]]) { g.strokeStyle = `rgba(${dark ? "14,7,0" : "92,46,0"},${a * (dark ? 1.9 : 1.25) * (1 - off * 0.7)})`; g.lineWidth = lw; g.stroke(paths[k]) }
      g.translate(-4.6, -6); g.strokeStyle = `rgba(255,255,255,${(dark ? 0.16 : 0.5) * (1 - off * 0.6)})`; g.lineWidth = 1.6; g.stroke(paths[k]); g.restore()
    }
    if (dark) { g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = conic("rgba(214,214,232,.28)", alpha(c.hi, 0.55)); g.lineWidth = 1.1; g.stroke(paths[n - 1]); g.restore() }
    well(g, G, tone); slice(g, G, paths[n - 1]); rim(g, G)
    if (S.trail.x > 0.01) trails(g, G, scale)
    names(g, G)
    const top = edgeAt(n - 1, S.here, G), [ox, oy] = at(G, S.here, top), r = G.phone ? 10 : 14
    if (S.now) ball(g, { x: ox, y: oy, r }, c, { x: clamp((G.cx - ox) / G.R, -1, 1) * 0.5, y: clamp((G.cy - oy) / G.R, -1, 1) * 0.5 })
    onPlace({ orb: { x: ox, y: oy }, late: S.late, rows: S.rows, G, rowY, notch: (q, ring) => at(G, q, G.R + (G.phone ? 13 : 16) + ring * (G.phone ? 2.6 : 6.5)), month: (i) => at(G, (i + 0.5) / 12, G.R + (G.phone ? 38 : 44) + S.trail.x * (G.phone ? 6 : 15)), veil: (i) => (G.phone ? 1 : clamp((Math.abs(wrap((i + 0.5) / 12 - S.pos)) - 0.07) / 0.05, 0, 1)) })
  }
  const rowY = (G, i) => G.cy + (i - (S.count - 1) / 2) * Math.min(64, (S.h - 250) / S.count)
  /** Dipteki ışık çevreye taşar */
  function glow(g, G, cut) { const R = G.R * 1.5, q = g.createRadialGradient(G.cx, G.cy, G.R * 0.6, G.cx, G.cy, R); q.addColorStop(0, alpha(S.c.hi, (S.dark ? 0.3 : 0.34) * (1 - cut * 0.85))); q.addColorStop(1, alpha(S.c.hi, 0)); g.fillStyle = q; g.fillRect(G.cx - R, G.cy - R, R * 2, R * 2) }
  /** Dip: ışığın kaynağı, seçilen haftanın tarihi burada yazar */
  function well(g, G, tone) { const r = G.r0 * 0.96, next = S.ahead, q = g.createRadialGradient(G.cx - r * 0.2, G.cy - r * 0.24, r * 0.1, G.cx, G.cy, r); q.addColorStop(0, "#ffffff"); q.addColorStop(0.62, ramp(next ? tone.next : tone.past, 0.02)); q.addColorStop(1, ramp(next ? tone.next : tone.past, 0.16)); g.beginPath(); g.arc(G.cx, G.cy, r, 0, TAU); g.fillStyle = q; g.fill(); g.save(); g.clip(); g.translate(3, 4); for (const [lw, a] of [[20, 0.025], [14, 0.03], [9, 0.04], [5, 0.055], [2.5, 0.08]]) { g.strokeStyle = `rgba(92,46,0,${a * 1.2})`; g.lineWidth = lw; g.beginPath(); g.arc(G.cx, G.cy, r, 0, TAU); g.stroke() } g.restore() }
  /** Seçilen hafta: ışığın yardığı dilim */
  function slice(g, G, outer) {
    const a0 = G.face - TAU / 104, a1 = G.face + TAU / 104, far = G.R * 1.3
    g.save(); g.clip(outer); g.beginPath(); g.arc(G.cx, G.cy, G.r0 * 0.96, a0, a1); g.lineTo(G.cx + Math.cos(a1) * far, G.cy + Math.sin(a1) * far); g.lineTo(G.cx + Math.cos(a0) * far, G.cy + Math.sin(a0) * far); g.closePath()
    g.fillStyle = "rgba(255,255,255,.3)"; g.fill(); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 1; g.stroke(); g.restore()
  }
  /** Çember: 52 hafta çentiği, ay başları uzun */
  function rim(g, G) {
    const { c } = S; g.save(); g.lineCap = "round"
    for (let i = 0; i < 52; i++) { const t = i / 52, near = G.phone && Math.abs(wrap(t + 0.5 / 52 - S.pos)) < 0.011, r = G.R + 6, [x, y] = at(G, t + 0.5 / 52, r), [x2, y2] = at(G, t + 0.5 / 52, r + (near ? 8 : 3)); g.strokeStyle = near ? c.light : c.line2; g.lineWidth = near ? 2 : 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke() }
    for (const q of S.notches) { const r = G.R + (G.phone ? 13 : 16) + q.ring * (G.phone ? 2.6 : 6.5), a = angle(G, q.a), b = angle(G, Math.max(q.b, q.a + 0.006)); g.strokeStyle = alpha(c.ink, (S.dark ? 0.34 : 0.26) * q.k); g.lineWidth = S.ghosts.length ? (G.phone ? 2 : 4) : 5.5; g.beginPath(); g.arc(G.cx, G.cy, r, a, b); g.stroke() }
    g.restore()
  }
  /** Üst üste yıllar: her yılın dış kenarı bir yaş halkası */
  function trails(g, G, scale) {
    const { c, dark } = S; g.save(); g.lineJoin = "round"; g.font = `560 10px ${c.font}`; g.textAlign = "center"; g.textBaseline = "middle"
    const near = (y, q) => { const x = ((((S.pos + (q - G.face) / TAU) % 1) + 1) % 1) * 52 - 0.5, f = Math.floor(x); return G.r0 + mix(y.v[(f + 52) % 52], y.v[(f + 1) % 52], x - f) * scale }, set = []
    S.ghosts.forEach((y, i) => { const path = loop(G, (q) => G.r0 + y.v[q] * scale); g.globalAlpha = S.trail.x * mix(0.5, 1, (i + 1) / S.ghosts.length); g.strokeStyle = dark ? "rgba(0,0,0,.65)" : "rgba(255,255,255,.85)"; g.lineWidth = 3; g.stroke(path); g.strokeStyle = y.ahead ? (dark ? c.hi : c.core) : dark ? "#f3f3f7" : c.ink; g.lineWidth = 1.2; g.stroke(path) })
    // Yıl etiketi kendi çizgisinde durur; öncekine değiyorsa çizgi boyunca kayar
    let a = G.face + Math.PI * (G.phone ? 0.42 : 0.74)
    S.ghosts.forEach((y) => {
      let X, Y, n = 0; do { a += 0.06; const r = near(y, a); X = G.cx + Math.cos(a) * r; Y = G.cy + Math.sin(a) * r } while (n++ < 40 && set.some(([x, z]) => Math.abs(x - X) < 37 && Math.abs(z - Y) < 19)); set.push([X, Y])
      g.globalAlpha = S.trail.x; g.fillStyle = c.paper; g.beginPath(); g.roundRect(X - 17, Y - 8, 34, 16, 8); g.fill(); g.fillStyle = y.ahead ? c.core : c.ink; g.fillText(String(y.year), X, Y + 0.5)
    }); g.restore()
  }
  /** Aile adları: halkanın tepeye denk gelen yerinde, sığıyorsa */
  function names(g, G) {
    const t = S.pos + (-Math.PI / 2 - G.face) / TAU, lit = (((t % 1) + 1) % 1) > clamp(S.edge.x, 0, 1); g.save(); g.textAlign = "center"; g.textBaseline = "middle"
    const rim0 = edgeAt(S.rings.length - 1, S.here, G), near = (p, x, y) => Math.abs(p[0] - x) < 54 && Math.abs(p[1] - y) < 22
    let low = G.r0
    S.rings.forEach((r, k) => { const up = edgeAt(k, t, G), fat = up - low, y = G.cy - (up + low) / 2, off = S.focus != null && S.focus !== k ? S.fade.x : 0; low = up; if (fat < (G.phone ? 11.5 : 12.5) || (S.now && near(at(G, S.here, rim0), G.cx, y))) return; const u = (k + 1) / S.rings.length; g.globalAlpha = (1 - off * 0.7) * S.late * clamp(1 - S.trail.x, 0, 1); g.font = `540 ${clamp(fat * 0.55, 9.5, 12.5)}px ${S.c.font}`; g.fillStyle = S.dark && off > 0.5 ? "#f3f3f7" : lit ? (S.dark ? (u > 0.56 ? "#ffe9c4" : "#1a0d00") : "#3d2100") : u > 0.52 && off < 0.5 ? "#ffffff" : "#15151d"; g.fillText(r.short, G.cx, y + 0.5) }); g.restore()
  }
  /** Yelpaze: dilimin ışığı ürünlere dağılır; şeridin kalınlığı ürünün o haftaki satışı */
  function fan(g, G) {
    const { c, dark } = S, list = [...S.rows.values()].sort((a, b) => a.y.x - b.y.x), all = list.reduce((s, r) => s + r.thick.x, 0) || 1, x0 = G.cx + edgeAt(S.rings.length - 1, S.pos, G) - 4, x1 = S.listX.x - 12, wide = Math.min(46, G.R * 0.16)
    let y0 = G.cy - wide / 2
    for (const r of list) {
      const h0 = (wide * r.thick.x) / all, y = rowY(G, r.y.x), h1 = 3 + 30 * r.thick.x, m = mix(x0, x1, 0.5), q = g.createLinearGradient(x0, 0, x1, 0), on = S.hot === r.code ? 1 : 0, lit = S.ahead, a = r.a.x * S.late * (S.hot && !on ? 0.5 : 1)
      q.addColorStop(0, alpha(lit ? c.light : c.ink, (dark ? 0.9 : 0.8) * a)); q.addColorStop(0.3, alpha(lit ? c.hi : c.ink4, 0.62 * a)); q.addColorStop(1, alpha(lit ? c.hi : c.ink4, (on ? 0.7 : 0.26) * a)); g.fillStyle = q
      g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(m, y0, m, y - h1 / 2, x1, y - h1 / 2); g.lineTo(x1, y + h1 / 2); g.bezierCurveTo(m, y + h1 / 2, m, y0 + h0, x0, y0 + h0); g.closePath(); g.fill(); y0 += h0
    }
  }
  return { set, size, turn, grab, drag, release, hit, over, geo, wake, pos: () => S.pos, goal: () => S.goal, held: () => !!S.held, stop: () => { cancelAnimationFrame(id); id = 0 } }
}
